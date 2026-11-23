import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real data. Every file name and slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const CREATE_PAGE_URL = '/admin/collections/pages/create'
const MAX_BYTES = 5 * 1024 * 1024

// A valid 1x1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

async function seedMedia(name: string) {
  const payload = await getPayload({ config })
  // The Local API bypasses access, which is how tests seed data.
  return payload.create({
    collection: 'media',
    data: { alt: 'Test image' },
    file: { data: PNG, mimetype: 'image/png', name, size: PNG.length },
  })
}

async function seedPage(slug: string, featuredImage?: number) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: { title: `${tag} ${slug}`, slug, _status: 'draft', featuredImage },
  })
}

const mediaNamed = async (name: string) => {
  const payload = await getPayload({ config })
  return payload.find({ collection: 'media', where: { filename: { like: name } } })
}

const toast = (page: Page, type: 'success' | 'error') =>
  page.locator(`[data-sonner-toast][data-type="${type}"]`).first()

// The picker and the create drawer. Payload renders each as a drawer on top of the page.
const picker = (page: Page) => page.locator('.list-drawer')
// The page has two media fields (featured image and SEO image); these specs cover the featured one.
const field = (page: Page) => page.locator('#field-featuredImage')

// Filters the picker by file name.
const searchPicker = (page: Page, text: string) =>
  picker(page).locator('input[type="search"], .search-filter__input').first().fill(text)

async function openPicker(page: Page) {
  await field(page).locator('.upload__listToggler').click()
  await expect(picker(page)).toBeVisible()
}

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  // Pages first: they point at media.
  await payload.delete({ collection: 'pages', where: { slug: { like: tag } } })
  await Promise.all([
    payload.delete({ collection: 'media', where: { filename: { like: tag } } }),
    admin?.remove(),
  ])
})

test.describe('signed-out visitor', () => {
  test('should refuse to read the media list through the API (S08)', async ({ request }) => {
    const response = await request.get('/api/media')

    expect([401, 403]).toContain(response.status())
  })
})

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.request.post('/api/users/login', {
      data: { email: admin.email, password: admin.password },
    })
    expect(response).toBeOK()
  })

  test.describe('CMS-F06-S08: pick media', () => {
    test('should open the picker when the administrator clicks the media field (AC01)', async ({
      page,
    }) => {
      await page.goto(CREATE_PAGE_URL)

      await openPicker(page)

      await expect(picker(page)).toContainText('Media')
    })

    test('should set the clicked item as the field value and close the picker (AC02, AC04)', async ({
      page,
    }) => {
      const name = `${tag}-pick.png`
      await seedMedia(name)
      await page.goto(CREATE_PAGE_URL)
      await openPicker(page)
      await searchPicker(page, `${tag}-pick`)

      await picker(page).locator('tbody tr', { hasText: name }).getByText(name).first().click()

      await expect(picker(page)).toBeHidden()
      await expect(field(page)).toContainText(name)
    })

    test('should keep the chosen image after the page is saved (AC02)', async ({ page }) => {
      const name = `${tag}-keep.png`
      const media = await seedMedia(name)
      const created = await seedPage(`${tag}-keep`)
      await page.goto(`/admin/collections/pages/${created.id}`)
      await openPicker(page)
      await searchPicker(page, `${tag}-keep`)
      await picker(page).locator('tbody tr', { hasText: name }).getByText(name).first().click()

      await page.getByRole('button', { name: 'Save Draft' }).click()

      await expect(toast(page, 'success')).toBeVisible()
      const payload = await getPayload({ config })
      const stored = await payload.findByID({ collection: 'pages', id: created.id, depth: 0 })
      expect(stored.featuredImage).toBe(media.id)
    })

    test('should keep the old value when the administrator closes the picker without choosing (AC04)', async ({
      page,
    }) => {
      const media = await seedMedia(`${tag}-old.png`)
      const created = await seedPage(`${tag}-old`, media.id)
      await page.goto(`/admin/collections/pages/${created.id}`)

      await openPicker(page)
      await page.keyboard.press('Escape')

      await expect(picker(page)).toBeHidden()
      await expect(field(page)).toContainText(`${tag}-old.png`)
    })

    test('should show a prompt to upload when the picker has no media (AC03)', async ({ page }) => {
      await page.goto(CREATE_PAGE_URL)
      await openPicker(page)

      // A search that matches nothing gives the same empty state as an empty library.
      await searchPicker(page, `${tag}-no-such-file`)

      await expect(picker(page).getByRole('button', { name: /create new/i })).toBeVisible()
    })
  })

  test.describe('CMS-F06-S09: upload from the picker', () => {
    test('should offer an upload inside the picker (AC02)', async ({ page }) => {
      await page.goto(CREATE_PAGE_URL)

      await expect(page.locator('.upload__createNewToggler')).toBeVisible()
    })

    test('should let the administrator choose a file uploaded in the picker (AC03)', async ({
      page,
    }) => {
      const name = `${tag}-fresh.png`
      await page.goto(CREATE_PAGE_URL)

      await page.locator('.upload__createNewToggler').click()
      await page.locator('.drawer__content input[type="file"]').setInputFiles({
        name,
        mimeType: 'image/png',
        buffer: PNG,
      })
      await page.locator('.drawer__content').getByLabel('Alt text').fill('Fresh image')
      await page
        .locator('.drawer__content')
        .getByRole('button', { name: 'Save', exact: true })
        .click()

      await expect(field(page)).toContainText(name)
      expect((await mediaNamed(name)).totalDocs).toBe(1)
    })

    test('should reject a file over 5 MB uploaded in the picker (AC01)', async ({ page }) => {
      const name = `${tag}-big.png`
      await page.goto(CREATE_PAGE_URL)

      await page.locator('.upload__createNewToggler').click()
      await page.locator('.drawer__content input[type="file"]').setInputFiles({
        name,
        mimeType: 'image/png',
        buffer: Buffer.alloc(MAX_BYTES + 1),
      })

      await expect(toast(page, 'error')).toBeVisible()
      expect((await mediaNamed(name)).totalDocs).toBe(0)
    })

    test('should reject a file type that is not allowed in the picker (AC01)', async ({ page }) => {
      const name = `${tag}-bad.txt`
      await page.goto(CREATE_PAGE_URL)

      await page.locator('.upload__createNewToggler').click()
      await page.locator('.drawer__content input[type="file"]').setInputFiles({
        name,
        mimeType: 'text/plain',
        buffer: Buffer.from('not an image'),
      })

      await expect(toast(page, 'error')).toBeVisible()
      expect((await mediaNamed(name)).totalDocs).toBe(0)
    })

    test('should refuse a file with a misleading extension at the server (AC01)', async ({
      page,
    }) => {
      const name = `${tag}-fake.png`

      const response = await page.request.post('/api/media', {
        multipart: {
          _payload: JSON.stringify({ alt: 'Fake' }),
          file: { name, mimeType: 'image/png', buffer: Buffer.from('plain text, not a PNG') },
        },
      })

      expect(response.status()).toBeGreaterThanOrEqual(400)
      expect((await mediaNamed(name)).totalDocs).toBe(0)
    })
  })
})
