import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real media. Every file name starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const CREATE_URL = '/admin/collections/media/create'
const TOO_LARGE = 'This file is too large.'
const MB = 1024 * 1024

// A valid 1x1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

// A PNG padded to an exact size. Bytes after the PNG data are ignored by decoders, so the
// content stays an allowed image and only the size changes.
const pngOfSize = (bytes: number) => Buffer.concat([PNG, Buffer.alloc(bytes - PNG.length)])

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

// Alt text is required since CMS-F06-S05, so every upload carries it.
const choose = async (page: Page, name: string, mimeType: string, buffer: Buffer) => {
  await page.locator('input[type="file"]').setInputFiles({ name, mimeType, buffer })
  await page.getByLabel('Alt text').fill('Test image')
}

// Sends the file straight to the API, as a script would, skipping the browser check.
const upload = (page: Page, name: string, mimeType: string, buffer: Buffer) =>
  page.request.post('/api/media', {
    multipart: { alt: 'Test image', file: { name, mimeType, buffer } },
  })

test.describe('AC01 and AC03: the browser rejects an oversized file at once', () => {
  test('should show the message and keep the file out of the form for a 6 MB file', async ({
    page,
  }) => {
    const name = `${tag}-browser-big.png`
    await page.goto(CREATE_URL)

    await choose(page, name, 'image/png', pngOfSize(6 * MB))

    await expect(toast(page, 'error')).toContainText(TOO_LARGE)
    await expect(page.getByText(name)).toHaveCount(0)
    expect((await filesNamed(name)).totalDocs).toBe(0)
  })
})

test.describe('AC01, AC03 and AC04: the server rejects an oversized file', () => {
  test('should refuse a 6 MB file sent to the API and create no record', async ({ page }) => {
    const name = `${tag}-api-big.png`

    const response = await upload(page, name, 'image/png', pngOfSize(6 * MB))

    expect(response.status()).toBe(400)
    expect(await response.text()).toContain(TOO_LARGE)
    expect((await filesNamed(name)).totalDocs).toBe(0)
  })

  test('should refuse a file just over 5 MB', async ({ page }) => {
    const name = `${tag}-api-edge.png`

    const response = await upload(page, name, 'image/png', pngOfSize(5 * MB + 1))

    expect(response.status()).toBe(400)
    expect((await filesNamed(name)).totalDocs).toBe(0)
  })

  test('should refuse a file that is both too large and the wrong type', async ({ page }) => {
    const name = `${tag}-api-big.txt`

    const response = await upload(page, name, 'text/plain', Buffer.alloc(6 * MB, 'a'))

    expect(response.status()).toBe(400)
    // The size check runs first, so the size message wins.
    expect(await response.text()).toContain(TOO_LARGE)
    expect((await filesNamed(name)).totalDocs).toBe(0)
  })

  test('should deny an oversized upload without a session', async ({ playwright }) => {
    const anonymous = await playwright.request.newContext({
      baseURL: test.info().project.use.baseURL,
    })
    const name = `${tag}-anon-big.png`

    const response = await anonymous.post('/api/media', {
      multipart: { file: { name, mimeType: 'image/png', buffer: pngOfSize(6 * MB) } },
    })

    expect([401, 403]).toContain(response.status())
    expect((await filesNamed(name)).totalDocs).toBe(0)
    await anonymous.dispose()
  })
})

test.describe('AC02 and AC05: a file within the limit is accepted', () => {
  test('should accept a file of exactly 5 MB', async ({ page }) => {
    const name = `${tag}-api-limit.png`

    const response = await upload(page, name, 'image/png', pngOfSize(5 * MB))

    expect(response.status()).toBe(201)
    expect((await filesNamed(name)).totalDocs).toBe(1)
  })

  test('should accept a small PNG through the form', async ({ page }) => {
    const name = `${tag}-form-ok.png`
    await page.goto(CREATE_URL)

    await choose(page, name, 'image/png', PNG)
    await page.getByRole('button', { name: 'Save', exact: true }).click()

    await expect(toast(page, 'success')).toBeVisible()
    expect((await filesNamed(name)).totalDocs).toBe(1)
  })
})
