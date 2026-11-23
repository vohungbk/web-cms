import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real data. Every file name and slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/pages'
const SAVE_DRAFT = 'Save Draft'
const PAGES_API = '**/api/pages/**'

// A valid 1x1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

const toast = (page: Page, type: 'success' | 'error') =>
  page.locator(`[data-sonner-toast][data-type="${type}"]`).first()

const picker = (page: Page) => page.locator('.list-drawer')
const seoImage = (page: Page) => page.locator('#field-seo__image')

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

async function seedMedia(name: string) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'media',
    data: { alt: 'Test image' },
    file: { data: PNG, mimetype: 'image/png', name, size: PNG.length },
  })
}

async function seedPage(slug: string, data: Record<string, unknown> = {}) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: { title: `${tag} ${slug}`, slug, _status: 'draft', ...data },
  })
}

async function storedSeoImage(id: number | string) {
  const payload = await getPayload({ config })
  const doc = await payload.findByID({ collection: 'pages', id, depth: 0, draft: true })
  return doc.seo?.image ?? null
}

async function pickSeoImage(page: Page, name: string, search: string) {
  await seoImage(page).locator('.upload__listToggler').click()
  await picker(page).locator('input[type="search"], .search-filter__input').first().fill(search)
  await picker(page).locator('tbody tr', { hasText: name }).getByText(name).first().click()
  await expect(picker(page)).toBeHidden()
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

test.describe('CMS-F08-S06: choose SEO image', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('should choose an SEO image from Media and store the reference (S06-AC01, AC03)', async ({
    page,
  }) => {
    const name = `${tag}-seo.png`
    const media = await seedMedia(name)
    const created = await seedPage(`${tag}-choose`)
    await page.goto(`${LIST_URL}/${created.id}`)

    await pickSeoImage(page, name, `${tag}-seo`)
    await page.getByRole('button', { name: SAVE_DRAFT }).click()

    await expect(toast(page, 'success')).toBeVisible()
    expect(await storedSeoImage(created.id)).toBe(media.id)
  })

  test('should save a page with no SEO image (S06-AC01)', async ({ page }) => {
    const created = await seedPage(`${tag}-none`)
    await page.goto(`${LIST_URL}/${created.id}`)

    await page.getByLabel('Title').fill(`${tag} none changed`)
    await page.getByRole('button', { name: SAVE_DRAFT }).click()

    await expect(toast(page, 'success')).toBeVisible()
    expect(await storedSeoImage(created.id)).toBeNull()
  })

  test('should keep the old SEO image when the picker is closed without choosing (S06-AC03)', async ({
    page,
  }) => {
    const media = await seedMedia(`${tag}-keepseo.png`)
    const created = await seedPage(`${tag}-keepseo`, { seo: { image: media.id } })
    await page.goto(`${LIST_URL}/${created.id}`)

    await seoImage(page).locator('.upload__listToggler').click()
    await page.keyboard.press('Escape')

    await expect(seoImage(page)).toContainText(`${tag}-keepseo.png`)
    expect(await storedSeoImage(created.id)).toBe(media.id)
  })

  test('should clear the SEO image of the page when the media file is deleted (S06-AC02)', async () => {
    // The public page then shows the default social image (covered in seo-metadata.spec.ts).
    const payload = await getPayload({ config })
    const media = await seedMedia(`${tag}-gone.png`)
    const created = await seedPage(`${tag}-deleted`, { seo: { image: media.id } })

    await payload.delete({ collection: 'media', id: media.id })

    expect(await storedSeoImage(created.id)).toBeNull()
  })
})

test.describe('CMS-F08-S09: values on the public page', () => {
  test('should show the SEO image of the page in the metadata (S09-AC01)', async ({ page }) => {
    const media = await seedMedia(`${tag}-public.png`)
    const slug = `${tag}-public`
    await seedPage(slug, {
      _status: 'published',
      seo: { title: `${tag} Own title`, image: media.id },
    })

    await page.goto(`/${slug}`)

    await expect(page).toHaveTitle(`${tag} Own title`)
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      new RegExp(`${tag}-public`),
    )
  })

  test('should serve the page at its slug and 404 for a slug that is not saved (S09-AC02)', async ({
    page,
  }) => {
    const slug = `${tag}-url`
    await seedPage(slug, { _status: 'published' })

    expect((await page.goto(`/${slug}`))?.status()).toBe(200)
    expect((await page.goto(`/${slug}-missing`))?.status()).toBe(404)
  })

  test('should show new values after the page is saved again (S09-AC03)', async ({ page }) => {
    await signIn(page)
    const slug = `${tag}-change`
    const created = await seedPage(slug, { _status: 'published', seo: { title: `${tag} Old` } })
    await page.goto(`/${slug}`)
    await expect(page).toHaveTitle(`${tag} Old`)

    // Through the API of the site, so the cache of the public page is refreshed as in the admin.
    const response = await page.request.patch(`/api/pages/${created.id}`, {
      data: { _status: 'published', seo: { title: `${tag} New` } },
    })
    expect(response).toBeOK()

    await page.goto(`/${slug}`)
    await expect(page).toHaveTitle(`${tag} New`)
  })
})

test.describe('CMS-F08-S10: SEO panel states', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('should tell the administrator that empty fields use the defaults (S10-AC01)', async ({
    page,
  }) => {
    const created = await seedPage(`${tag}-empty`)

    await page.goto(`${LIST_URL}/${created.id}`)

    await expect(
      page.getByText('Leave a field empty to use the defaults from Site Settings.'),
    ).toBeVisible()
    await expect(page.getByLabel('SEO title')).toHaveValue('')
  })

  test('should show a loading message and block a second save while saving (S10-AC02)', async ({
    page,
  }) => {
    const created = await seedPage(`${tag}-loading`)
    await page.goto(`${LIST_URL}/${created.id}`)
    let release!: () => void
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route(PAGES_API, async (route) => {
      if (route.request().method() !== 'GET') await gate
      await route.continue()
    })
    await page.getByLabel('SEO title').fill(`${tag} Slow`)

    await page.getByRole('button', { name: SAVE_DRAFT }).click()

    await expect(page.getByText('Submitting...')).toBeVisible()
    await expect(page.getByRole('button', { name: SAVE_DRAFT })).toBeDisabled()
    release()
    await expect(toast(page, 'success')).toBeVisible()
  })

  test('should confirm when the SEO values are saved (S10-AC03)', async ({ page }) => {
    const created = await seedPage(`${tag}-saved`)
    await page.goto(`${LIST_URL}/${created.id}`)

    await page.getByLabel('SEO title').fill(`${tag} Saved`)
    await page.getByRole('button', { name: SAVE_DRAFT }).click()

    await expect(toast(page, 'success')).toContainText(/success/i)
  })
})
