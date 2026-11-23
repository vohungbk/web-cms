import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'
import sharp from 'sharp'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real media. Every file name starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const CREATE_URL = '/admin/collections/media/create'
const NOT_ALLOWED = 'This file type is not allowed.'

// A valid 1x1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const TEXT = Buffer.from('this is plain text, not an image')
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')

const raster = (format: 'jpeg' | 'webp' | 'avif' | 'gif') =>
  sharp({ create: { width: 2, height: 2, channels: 3, background: '#808080' } })
    .toFormat(format)
    .toBuffer()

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

test.beforeEach(async ({ page }) => {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
})

const choose = (page: Page, name: string, mimeType: string, buffer: Buffer) =>
  page.locator('input[type="file"]').setInputFiles({ name, mimeType, buffer })

// Alt text is required since CMS-F06-S05, so every save and upload carries it.
const save = async (page: Page) => {
  await page.getByLabel('Alt text').fill('Test image')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
}

// Sends the file straight to the API, as a script would, skipping the browser check.
const upload = (page: Page, name: string, mimeType: string, buffer: Buffer) =>
  page.request.post('/api/media', {
    multipart: { alt: 'Test image', file: { name, mimeType, buffer } },
  })

test.describe('AC01 and AC05: the browser rejects a disallowed type at once', () => {
  test('should show the message and keep the file out of the form for a text file', async ({
    page,
  }) => {
    const name = `${tag}-browser.txt`
    await page.goto(CREATE_URL)

    await choose(page, name, 'text/plain', TEXT)

    await expect(toast(page, 'error')).toContainText(NOT_ALLOWED)
    await expect(page.getByText(name)).toHaveCount(0)
  })

  test('should show the message for an SVG file (AC04)', async ({ page }) => {
    await page.goto(CREATE_URL)

    await choose(page, `${tag}-browser.svg`, 'image/svg+xml', SVG)

    await expect(toast(page, 'error')).toContainText(NOT_ALLOWED)
  })
})

test.describe('AC01, AC05 and AC06: the server rejects a disallowed type', () => {
  test('should refuse a text file sent to the API and create no record', async ({ page }) => {
    const name = `${tag}-api.txt`

    const response = await upload(page, name, 'text/plain', TEXT)

    expect(response.status()).toBe(400)
    expect(await response.text()).toContain(NOT_ALLOWED)
    expect((await filesNamed(name)).totalDocs).toBe(0)
  })

  test('should refuse an SVG sent to the API and create no record (AC04)', async ({ page }) => {
    const name = `${tag}-api.svg`

    const response = await upload(page, name, 'image/svg+xml', SVG)

    expect(response.status()).toBe(400)
    expect((await filesNamed(name)).totalDocs).toBe(0)
  })
})

test.describe('AC02: a misleading extension is rejected after a server check', () => {
  test('should refuse text named .png even when the type says image/png', async ({ page }) => {
    const name = `${tag}-fake.png`

    const response = await upload(page, name, 'image/png', TEXT)

    expect(response.status()).toBe(400)
    expect(await response.text()).toContain(NOT_ALLOWED)
    expect((await filesNamed(name)).totalDocs).toBe(0)
  })

  test('should show an error and keep no record when Save sends text named .png', async ({
    page,
  }) => {
    const name = `${tag}-fake-ui.png`
    await page.goto(CREATE_URL)

    // The browser trusts the type it reports, so the file reaches the form. The server stops it.
    await choose(page, name, 'image/png', TEXT)
    await save(page)

    await expect(toast(page, 'error')).toBeVisible()
    expect((await filesNamed(name)).totalDocs).toBe(0)
  })

  test('should refuse SVG named .png', async ({ page }) => {
    const name = `${tag}-svg-as.png`

    const response = await upload(page, name, 'image/png', SVG)

    expect(response.status()).toBe(400)
    expect((await filesNamed(name)).totalDocs).toBe(0)
  })
})

test.describe('AC03 and AC07: the five image types are accepted', () => {
  test('should accept a PNG', async ({ page }) => {
    const name = `${tag}-ok.png`

    const response = await upload(page, name, 'image/png', PNG)

    expect(response.status()).toBe(201)
    expect((await filesNamed(name)).totalDocs).toBe(1)
  })

  for (const [format, mimeType] of [
    ['jpeg', 'image/jpeg'],
    ['webp', 'image/webp'],
    ['avif', 'image/avif'],
    ['gif', 'image/gif'],
  ] as const) {
    test(`should accept a ${format.toUpperCase()}`, async ({ page }) => {
      const name = `${tag}-ok.${format}`

      const response = await upload(page, name, mimeType, await raster(format))

      expect(response.status()).toBe(201)
      expect((await filesNamed(name)).totalDocs).toBe(1)
    })
  }

  test('should accept a valid PNG through the form', async ({ page }) => {
    const name = `${tag}-form-ok.png`
    await page.goto(CREATE_URL)

    await choose(page, name, 'image/png', PNG)
    await save(page)

    await expect(toast(page, 'success')).toBeVisible()
    expect((await filesNamed(name)).totalDocs).toBe(1)
  })
})
