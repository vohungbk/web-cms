import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'
import sharp from 'sharp'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real media. Every file name starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/media'

// A valid 1x1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

async function seed(name: string, file: Buffer = PNG, mimetype = 'image/png') {
  const payload = await getPayload({ config })
  // The Local API bypasses access, which is how tests seed data.
  return payload.create({
    collection: 'media',
    data: { alt: 'Test image' },
    file: { data: file, mimetype, name, size: file.length },
  })
}

const count = async (id: number | string) => {
  const payload = await getPayload({ config })
  const { totalDocs } = await payload.count({ collection: 'media', where: { id: { equals: id } } })
  return totalDocs
}

const save = (page: Page) => page.getByRole('button', { name: 'Save', exact: true }).click()
const rowFor = (page: Page, name: string) => page.locator('table tbody tr', { hasText: name })

// Delete sits in the "..." menu of the editor and asks for a confirmation.
async function openDeleteDialog(page: Page) {
  await page.locator('.doc-controls__popup .popup-button').click()
  await page.locator('#action-delete').click()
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

test.describe('signed-out visitor', () => {
  test('should send a visitor from Media Detail to the Sign In screen (S06-AC01)', async ({
    page,
  }) => {
    const doc = await seed(`${tag}-signedout.png`)
    await page.goto(`${LIST_URL}/${doc.id}`)
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('should refuse a delete request from a visitor with no session (S07-AC01)', async ({
    request,
  }) => {
    const doc = await seed(`${tag}-anondelete.png`)

    const response = await request.delete(`/api/media/${doc.id}`)

    expect([401, 403]).toContain(response.status())
    expect(await count(doc.id)).toBe(1)
  })
})

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    const response = await page.request.post('/api/users/login', {
      data: { email: admin.email, password: admin.password },
    })
    expect(response).toBeOK()
  })

  test.describe('CMS-F06-S06: Media Detail', () => {
    test('should open Media Detail with preview and metadata from the library (AC01)', async ({
      page,
    }) => {
      const name = `${tag}-open.png`
      await seed(name)
      await page.goto(`${LIST_URL}?search=${tag}-open`)

      await rowFor(page, name).getByText(name).first().click()

      await expect(page).toHaveURL(/\/admin\/collections\/media\/\w+/)
      const details = page.locator('.file-details')
      await expect(details).toContainText(name)
      await expect(details).toContainText('1x1')
      await expect(details).toContainText('image/png')
    })

    test('should show the metadata of a JPEG too (AC01)', async ({ page }) => {
      const jpeg = await sharp({
        create: { width: 2, height: 2, channels: 3, background: '#808080' },
      })
        .jpeg()
        .toBuffer()
      const doc = await seed(`${tag}-photo.jpg`, jpeg, 'image/jpeg')

      await page.goto(`${LIST_URL}/${doc.id}`)

      await expect(page.locator('.file-details')).toContainText('2x2')
      await expect(page.locator('.file-details')).toContainText('image/jpeg')
    })

    test('should show the file preview when Media Detail loads (AC03)', async ({ page }) => {
      const doc = await seed(`${tag}-preview.png`)

      await page.goto(`${LIST_URL}/${doc.id}`)

      const preview = page.locator('.file-details img').first()
      await expect(preview).toBeVisible()
      await expect
        .poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0)
    })

    test('should open the Media Library after Save (AC02)', async ({ page }) => {
      const doc = await seed(`${tag}-save.png`)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await page.getByLabel('Alt text').fill('Changed')
      await save(page)

      await expect(page).toHaveURL(new RegExp(`${LIST_URL}(\\?.*)?$`))
      const payload = await getPayload({ config })
      expect((await payload.findByID({ collection: 'media', id: doc.id })).alt).toBe('Changed')
    })

    test('should open the Media Library after Cancel (AC02)', async ({ page }) => {
      const doc = await seed(`${tag}-cancel.png`)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await page.getByRole('link', { name: 'Cancel' }).click()

      await expect(page).toHaveURL(new RegExp(`${LIST_URL}(\\?.*)?$`))
    })

    test('should stay on Media Detail when Save fails validation (AC02)', async ({ page }) => {
      const doc = await seed(`${tag}-invalid.png`)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await page.getByLabel('Alt text').fill('')
      await save(page)

      await expect(page.getByText('Alt text is required.')).toBeVisible()
      await expect(page).toHaveURL(new RegExp(`${LIST_URL}/${doc.id}`))
    })
  })

  test.describe('CMS-F06-S07: delete', () => {
    test('should delete the file only after the administrator confirms (AC01)', async ({
      page,
    }) => {
      const doc = await seed(`${tag}-confirm.png`)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await openDeleteDialog(page)
      await expect(page.locator('#confirm-action')).toBeVisible()
      expect(await count(doc.id)).toBe(1)

      await page.locator('#confirm-action').click()

      await expect.poll(() => count(doc.id)).toBe(0)
      expect(existsSync(path.resolve(process.cwd(), 'media', `${tag}-confirm.png`))).toBe(false)
    })

    test('should keep the file when the administrator cancels the dialog (AC02)', async ({
      page,
    }) => {
      const doc = await seed(`${tag}-keep.png`)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await openDeleteDialog(page)
      await page.locator('#confirm-cancel').click()

      await expect(page.locator('#confirm-action')).toBeHidden()
      expect(await count(doc.id)).toBe(1)
    })

    test('should not list a deleted file after the library reloads (AC04)', async ({ page }) => {
      const name = `${tag}-gone.png`
      const doc = await seed(name)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await openDeleteDialog(page)
      await page.locator('#confirm-action').click()
      await expect.poll(() => count(doc.id)).toBe(0)

      await page.goto(`${LIST_URL}?search=${tag}-gone`)
      await page.reload()

      await expect(rowFor(page, name)).toHaveCount(0)
    })

    test('should return 404 when the file was already deleted (AC01)', async ({ page }) => {
      const doc = await seed(`${tag}-twice.png`)
      expect((await page.request.delete(`/api/media/${doc.id}`)).status()).toBe(200)

      const again = await page.request.delete(`/api/media/${doc.id}`)

      expect(again.status()).toBe(404)
    })
  })

  test.describe('CMS-F06-S10: duplicate names', () => {
    test('should store both files when two files share a name (AC01, AC02)', async () => {
      const name = `${tag}-same.png`
      const other = await sharp({
        create: { width: 3, height: 3, channels: 3, background: '#ff0000' },
      })
        .png()
        .toBuffer()

      const first = await seed(name)
      const second = await seed(name, other)

      expect(second.id).not.toBe(first.id)
      expect(second.filename).not.toBe(first.filename)
      const payload = await getPayload({ config })
      // The earlier file keeps its own name and content.
      const earlier = await payload.findByID({ collection: 'media', id: first.id })
      expect(earlier).toMatchObject({ filename: name, width: 1, height: 1 })
      expect(await count(second.id)).toBe(1)
    })

    test('should store three files with one name under three different names (AC01)', async () => {
      const name = `${tag}-triple.png`

      const docs = [await seed(name), await seed(name), await seed(name)]

      expect(new Set(docs.map((doc) => doc.filename)).size).toBe(3)
    })

    test('should list each duplicate under its own name (AC03)', async ({ page }) => {
      const name = `${tag}-listed.png`
      const first = await seed(name)
      const second = await seed(name)
      await page.goto(`${LIST_URL}?search=${tag}-listed`)

      await expect(rowFor(page, first.filename!)).toHaveCount(1)
      await expect(rowFor(page, second.filename!)).toHaveCount(1)
      expect(first.filename).not.toBe(second.filename)
    })
  })
})
