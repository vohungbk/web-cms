import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real media. Every file name starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/media'

// A valid 1x1 PNG, so the thumbnail can be generated.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

async function createMedia(name: string) {
  const payload = await getPayload({ config })
  // Create is closed for requests; the Local API bypasses access, which is how tests seed data.
  await payload.create({
    collection: 'media',
    data: { alt: 'Test image' },
    file: { data: PNG, mimetype: 'image/png', name, size: PNG.length },
  })
}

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

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

const rowFor = (page: Page, name: string) => page.locator('table tbody tr', { hasText: name })

test.describe('signed-out access (CMS-F06-S12-AC05)', () => {
  test('should send a signed-out visitor from Media to the Sign In screen', async ({ page }) => {
    await page.goto(LIST_URL)
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('should send a visitor with an invalid session cookie to the Sign In screen', async ({
    page,
    baseURL,
  }) => {
    await page
      .context()
      .addCookies([{ name: 'payload-token', value: 'not-a-valid-token', url: baseURL! }])
    await page.goto(LIST_URL)
    await expect(page).toHaveURL(/\/admin\/login/)
  })
})

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F06-S01-AC01: thumbnails with file names', () => {
    test('should show a thumbnail and the file name for each media item', async ({ page }) => {
      await createMedia(`${tag}-multi-a.png`)
      await createMedia(`${tag}-multi-b.png`)

      await page.goto(`${LIST_URL}?search=${tag}-multi`)

      for (const name of [`${tag}-multi-a.png`, `${tag}-multi-b.png`]) {
        const row = rowFor(page, name)
        await expect(row).toBeVisible()
        await expect(row.locator('img')).toBeVisible()
      }
      await expect(page.getByText('No Media found')).toHaveCount(0)
    })

    test('should show a file with a long name', async ({ page }) => {
      const name = `${tag}-long-${'x'.repeat(80)}.png`
      await createMedia(name)

      await page.goto(`${LIST_URL}?search=${tag}-long`)

      await expect(rowFor(page, name)).toBeVisible()
    })
  })

  test.describe('CMS-F06-S01-AC02: library loads for a signed-in administrator', () => {
    test('should open the Media library without being sent to Sign In', async ({ page }) => {
      const response = await page.goto(LIST_URL)

      expect(response?.ok()).toBe(true)
      await expect(page.getByRole('heading', { name: 'Media' }).first()).toBeVisible()
    })
  })

  test.describe('CMS-F06-S01-AC03 and CMS-F06-S12-AC01: empty state', () => {
    test('should show the empty state when no media is listed', async ({ page }) => {
      await page.goto(`${LIST_URL}?search=${tag}-nothing-matches`)

      await expect(page.getByText('No Media found')).toBeVisible()
    })
  })
})
