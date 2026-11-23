import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import {
  ALT_TEXT_REQUIRED as REQUIRED,
  ALT_TEXT_TOO_LONG as TOO_LONG,
} from '../../src/lib/validation/media-alt-text'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real media. Every file name starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

// A valid 1x1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

async function seed(name: string, data: { alt: string; caption?: string }) {
  const payload = await getPayload({ config })
  // The Local API bypasses access, which is how tests seed data.
  return payload.create({
    collection: 'media',
    data,
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-${name}.png`, size: PNG.length },
  })
}

const stored = async (id: number | string) => {
  const payload = await getPayload({ config })
  return payload.findByID({ collection: 'media', id })
}

const save = (page: Page) => page.getByRole('button', { name: 'Save', exact: true }).click()
const toast = (page: Page, type: 'success' | 'error') =>
  page.locator(`[data-sonner-toast][data-type="${type}"]`).first()

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await Promise.all([
    payload.delete({ collection: 'media', where: { filename: { like: tag } } }),
    admin?.remove(),
  ])
})

test.describe('signed-out update', () => {
  test('should refuse an update request from a visitor with no session', async ({ request }) => {
    const doc = await seed('anonymous', { alt: 'Original' })

    const response = await request.patch(`/api/media/${doc.id}`, { data: { alt: 'Changed' } })

    expect([401, 403]).toContain(response.status())
    expect((await stored(doc.id)).alt).toBe('Original')
  })
})

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.request.post('/api/users/login', {
      data: { email: admin.email, password: admin.password },
    })
    expect(response).toBeOK()
  })

  test('should show Alt text and Caption on the Media Detail screen (S05-AC01)', async ({
    page,
  }) => {
    const doc = await seed('fields', { alt: 'Fields' })
    await page.goto(`/admin/collections/media/${doc.id}`)

    await expect(page.getByLabel('Alt text')).toBeVisible()
    await expect(page.getByLabel('Caption')).toBeVisible()
  })

  test('should store alt text and caption when the administrator saves (S05-AC02)', async ({
    page,
  }) => {
    const doc = await seed('save', { alt: 'Before' })
    await page.goto(`/admin/collections/media/${doc.id}`)

    await page.getByLabel('Alt text').fill('A red bicycle')
    await page.getByLabel('Caption').fill('Our new bike')
    await save(page)

    await expect(toast(page, 'success')).toBeVisible()
    expect(await stored(doc.id)).toMatchObject({ alt: 'A red bicycle', caption: 'Our new bike' })
  })

  test('should accept alt text of exactly 150 characters (S05-AC04)', async ({ page }) => {
    const doc = await seed('limit', { alt: 'Before' })
    await page.goto(`/admin/collections/media/${doc.id}`)

    await page.getByLabel('Alt text').fill('a'.repeat(150))
    await save(page)

    await expect(toast(page, 'success')).toBeVisible()
    expect((await stored(doc.id)).alt).toBe('a'.repeat(150))
  })

  test('should show an error and keep the old value for 151 characters (S05-AC05)', async ({
    page,
  }) => {
    const doc = await seed('toolong', { alt: 'Before' })
    await page.goto(`/admin/collections/media/${doc.id}`)

    await page.getByLabel('Alt text').fill('a'.repeat(151))
    await save(page)

    await expect(page.getByText(TOO_LONG)).toBeVisible()
    expect((await stored(doc.id)).alt).toBe('Before')
  })

  test('should show an error and keep the old value when alt text is empty (S05-AC05)', async ({
    page,
  }) => {
    const doc = await seed('empty', { alt: 'Before' })
    await page.goto(`/admin/collections/media/${doc.id}`)

    await page.getByLabel('Alt text').fill('')
    await save(page)

    await expect(page.getByText(REQUIRED)).toBeVisible()
    expect((await stored(doc.id)).alt).toBe('Before')
  })

  test('should save with an empty caption (S05-AC06)', async ({ page }) => {
    const doc = await seed('nocaption', { alt: 'Before', caption: 'Old caption' })
    await page.goto(`/admin/collections/media/${doc.id}`)

    await page.getByLabel('Caption').fill('')
    await save(page)

    await expect(toast(page, 'success')).toBeVisible()
    expect((await stored(doc.id)).caption ?? '').toBe('')
  })

  test('should refuse an API update with alt text over 150 characters (S05-AC05)', async ({
    page,
  }) => {
    const doc = await seed('api', { alt: 'Original' })

    const response = await page.request.patch(`/api/media/${doc.id}`, {
      data: { alt: 'a'.repeat(151) },
    })

    expect(response.status()).toBe(400)
    expect((await stored(doc.id)).alt).toBe('Original')
  })
})
