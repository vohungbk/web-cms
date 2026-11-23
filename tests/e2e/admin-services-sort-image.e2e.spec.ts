import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { SERVICE_SORT_ORDER_INVALID } from '../../src/lib/validation/service'
import type { Service } from '../../src/payload-types'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real data. Every file name and slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/services'
const CREATE_URL = `${LIST_URL}/create`

// A valid 1x1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

const picker = (page: Page) => page.locator('.list-drawer')
const imageField = (page: Page) => page.locator('#field-image')

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  // Services first: they point at media.
  await payload.delete({ collection: 'services', where: { slug: { like: tag } } })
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

async function seedMedia(name: string) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'media',
    data: { alt: 'Test image' },
    file: { data: PNG, mimetype: 'image/png', name, size: PNG.length },
  })
}

async function createService(
  slug: string,
  data: Partial<Pick<Service, 'sortOrder' | 'isFeatured' | 'image'>> = {},
) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'services',
    data: { title: `${tag} ${slug}`, slug, summary: 'A summary.', sortOrder: 0, ...data },
  })
}

async function findBySlug(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'services',
    where: { slug: { equals: slug } },
    depth: 0,
    limit: 1,
  })
  return docs[0]
}

async function fillRequired(page: Page, slug: string) {
  await page.getByLabel('Title').fill(`${tag} ${slug}`)
  await page.getByLabel('Slug').fill(slug)
  await page.getByLabel('Summary').fill('A summary.')
}

test.describe('service editor: sort order, featured and image', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F05-S04-AC01, AC02 and AC05: sort order', () => {
    test('should store a whole number, including a negative one (AC01)', async ({ page }) => {
      const slug = `${tag}-whole`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)
      await page.getByLabel('Sort order').fill('-7')

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toMatchObject({ sortOrder: -7 })
    })

    test('should show an error and store nothing for a decimal number (AC02)', async ({ page }) => {
      const slug = `${tag}-decimal`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)
      await page.getByLabel('Sort order').fill('2.5')

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page.getByText(SERVICE_SORT_ORDER_INVALID).first()).toBeVisible()
      expect(await findBySlug(slug)).toBeUndefined()
    })

    test('should default the sort order to 0 when the field is left alone (AC05)', async ({
      page,
    }) => {
      const slug = `${tag}-default`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toMatchObject({ sortOrder: 0 })
    })

    test('should default the sort order to 0 for a service created through the API (AC05)', async ({
      page,
    }) => {
      const slug = `${tag}-api-default`
      const response = await page.request.post('/api/services', {
        data: { title: `${tag} API`, slug, summary: 'A summary.' },
      })

      expect(response.status()).toBe(201)
      expect(await findBySlug(slug)).toMatchObject({ sortOrder: 0 })
    })
  })

  test.describe('CMS-F05-S05-AC01 and AC04: Featured checkbox', () => {
    test('should store the service as featured when the box is ticked (AC01)', async ({ page }) => {
      const slug = `${tag}-featured`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)
      await page.locator('#field-isFeatured').check()

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toMatchObject({ isFeatured: true })
    })

    test('should not feature a new service when the box is left unticked (AC04)', async ({
      page,
    }) => {
      const slug = `${tag}-plain`
      await page.goto(CREATE_URL)
      await expect(page.locator('#field-isFeatured')).not.toBeChecked()
      await fillRequired(page, slug)

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toMatchObject({ isFeatured: false })
    })

    test('should clear the flag when the box is unticked on an existing service (AC01)', async ({
      page,
    }) => {
      const slug = `${tag}-untick`
      const doc = await createService(slug, { isFeatured: true })
      await page.goto(`${LIST_URL}/${doc.id}`)

      await page.locator('#field-isFeatured').uncheck()
      await page.getByRole('button', { name: 'Save' }).click()

      await expect.poll(async () => (await findBySlug(slug))?.isFeatured).toBe(false)
    })
  })

  test.describe('CMS-F05-S06-AC01 and AC04: icon or image', () => {
    test('should choose an image from Media and store the reference', async ({ page }) => {
      const name = `${tag}-pick.png`
      const slug = `${tag}-with-image`
      const media = await seedMedia(name)
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)

      await imageField(page).locator('.upload__listToggler').click()
      await picker(page).locator('input[type="search"], .search-filter__input').first().fill(name)
      await picker(page).locator('tbody tr', { hasText: name }).getByText(name).first().click()
      await expect(picker(page)).toBeHidden()
      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toMatchObject({ image: media.id })
    })

    test('should save a service with no image', async ({ page }) => {
      const slug = `${tag}-no-image`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect((await findBySlug(slug))?.image ?? null).toBeNull()
    })

    test('should keep the old image when the picker is closed without choosing', async ({
      page,
    }) => {
      const media = await seedMedia(`${tag}-keep.png`)
      const doc = await createService(`${tag}-keep-image`, { image: media.id })
      await page.goto(`${LIST_URL}/${doc.id}`)

      await imageField(page).locator('.upload__listToggler').click()
      await page.keyboard.press('Escape')

      await expect(imageField(page)).toContainText(`${tag}-keep.png`)
      expect(await findBySlug(`${tag}-keep-image`)).toMatchObject({ image: media.id })
    })
  })
})
