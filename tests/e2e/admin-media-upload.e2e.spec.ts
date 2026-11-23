import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'
import sharp from 'sharp'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real media. Every file name starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/media'
const CREATE_URL = `${LIST_URL}/create`
const MEDIA_API = '**/api/media**'

// A valid 1x1 PNG, so the metadata can be generated.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

const filesNamed = async (name: string) => {
  const payload = await getPayload({ config })
  return payload.find({ collection: 'media', where: { filename: { equals: name } } })
}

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

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

// Picks a file on the create form and presses Save.
async function chooseAndSave(page: Page, name: string, mimeType = 'image/png', buffer = PNG) {
  await page.locator('input[type="file"]').setInputFiles({ name, mimeType, buffer })
  // Alt text is required since CMS-F06-S05.
  await page.getByLabel('Alt text').fill('Test image')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
}

// Makes every save request fail as if the connection dropped. Reads still pass.
const cutUploads = (page: Page) =>
  page.route(MEDIA_API, (route) =>
    route.request().method() === 'POST' ? route.abort('connectionreset') : route.continue(),
  )

test.describe('signed-out upload', () => {
  test('should refuse an upload request from a visitor with no session', async ({ request }) => {
    const name = `${tag}-anonymous.png`

    const response = await request.post('/api/media', {
      multipart: { file: { name, mimeType: 'image/png', buffer: PNG } },
    })

    expect([401, 403]).toContain(response.status())
    expect((await filesNamed(name)).totalDocs).toBe(0)
  })
})

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F06-S02-AC01: a valid image appears in the library', () => {
    test('should show an uploaded PNG in the Media library', async ({ page }) => {
      const name = `${tag}-valid.png`
      await page.goto(CREATE_URL)

      await chooseAndSave(page, name)
      await expect(toast(page, 'success')).toBeVisible()

      await page.goto(`${LIST_URL}?search=${tag}-valid`)
      await expect(page.locator('table tbody tr', { hasText: name })).toBeVisible()
    })

    test('should show an uploaded JPEG in the Media library', async ({ page }) => {
      const name = `${tag}-valid.jpg`
      const jpeg = await sharp({
        create: { width: 2, height: 2, channels: 3, background: '#808080' },
      })
        .jpeg()
        .toBuffer()
      await page.goto(CREATE_URL)

      await chooseAndSave(page, name, 'image/jpeg', jpeg)
      await expect(toast(page, 'success')).toBeVisible()

      expect((await filesNamed(name)).totalDocs).toBe(1)
    })
  })

  test.describe('CMS-F06-S02-AC02: file and metadata are stored', () => {
    test('should store the file name, type, size and dimensions', async () => {
      const name = `${tag}-metadata.png`
      const payload = await getPayload({ config })

      const doc = await payload.create({
        collection: 'media',
        data: { alt: 'Test image' },
        file: { data: PNG, mimetype: 'image/png', name, size: PNG.length },
      })

      const stored = await payload.findByID({ collection: 'media', id: doc.id })
      expect(stored).toMatchObject({
        filename: name,
        mimeType: 'image/png',
        filesize: PNG.length,
        width: 1,
        height: 1,
      })
      expect(stored.url).toBeTruthy()
    })
  })

  test.describe('CMS-F06-S02-AC03: an interrupted upload leaves nothing behind', () => {
    test('should show an error and keep no record when the request is cut', async ({ page }) => {
      const name = `${tag}-interrupted.png`
      await cutUploads(page)
      await page.goto(CREATE_URL)

      await chooseAndSave(page, name)

      await expect(toast(page, 'error')).toBeVisible()
      expect((await filesNamed(name)).totalDocs).toBe(0)
    })
  })

  test.describe('CMS-F06-S02-AC04: a retry after a failure succeeds', () => {
    test('should save the same file once the connection is back', async ({ page }) => {
      const name = `${tag}-retry.png`
      await cutUploads(page)
      await page.goto(CREATE_URL)
      await chooseAndSave(page, name)
      await expect(toast(page, 'error')).toBeVisible()

      await page.unroute(MEDIA_API)
      await page.getByRole('button', { name: 'Save', exact: true }).click()

      await expect(toast(page, 'success')).toBeVisible()
      expect((await filesNamed(name)).totalDocs).toBe(1)
    })
  })
})
