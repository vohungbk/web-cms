import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import {
  SLUG_CHANGE_WARNING,
  SLUG_INVALID,
  SLUG_IN_USE,
  SLUG_RESERVED,
} from '../../src/lib/validation/page'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real pages. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const CREATE_URL = '/admin/collections/pages/create'

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await Promise.all([
    payload.delete({ collection: 'pages', where: { slug: { like: tag } } }),
    admin?.remove(),
  ])
})

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

async function createPage(slug: string, status: 'draft' | 'published' = 'draft') {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: { title: `${tag} ${slug}`, slug, _status: status },
  })
}

async function findBySlug(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    draft: true,
    limit: 1,
  })
  return docs[0]
}

test.describe('slug field', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F08-S01-AC02: converted while typing', () => {
    test('should show lowercase letters and hyphens when the administrator types spaces and capitals', async ({
      page,
    }) => {
      await page.goto(CREATE_URL)
      await page.getByLabel('Slug').pressSequentially(`${tag} My Page`)

      await expect(page.getByLabel('Slug')).toHaveValue(`${tag}-my-page`)
    })

    test('should store the converted slug when the administrator saves', async ({ page }) => {
      await page.goto(CREATE_URL)
      await page.getByLabel('Title').fill(`${tag} Converted`)
      await page.getByLabel('Slug').fill(`${tag} Converted Slug`)
      await page.getByRole('button', { name: 'Save Draft' }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(`${tag}-converted-slug`)).toBeTruthy()
    })

    test('should convert a slug sent through the API too (AC06)', async () => {
      const doc = await createPage(`${tag}-Api Upper`)
      expect(doc.slug).toBe(`${tag}-api-upper`)
    })
  })

  test.describe('CMS-F08-S01-AC03 and AC07: other symbols', () => {
    test('should reject a slug with a symbol with a message and not save', async ({ page }) => {
      await page.goto(CREATE_URL)
      await page.getByLabel('Title').fill(`${tag} Symbols`)
      await page.getByLabel('Slug').fill(`${tag}!`)
      await expect(page.getByLabel('Slug')).toHaveValue(`${tag}!`)
      await page.getByRole('button', { name: 'Save Draft' }).click()

      await expect(page.getByText(SLUG_INVALID).first()).toBeVisible()
      await expect(page).toHaveURL(/\/create/)
    })
  })

  test.describe('CMS-F08-S01-AC04: reserved slugs', () => {
    for (const slug of ['admin', 'sitemap.xml']) {
      test(`should reject the reserved slug ${slug}`, async ({ page }) => {
        await page.goto(CREATE_URL)
        await page.getByLabel('Title').fill(`${tag} Reserved`)
        await page.getByLabel('Slug').fill(slug)
        await page.getByRole('button', { name: 'Save Draft' }).click()

        await expect(page.getByText(SLUG_RESERVED).first()).toBeVisible()
        await expect(page).toHaveURL(/\/create/)
      })
    }

    test('should reject a reserved slug sent through the API', async () => {
      await expect(createPage('Admin')).rejects.toThrow()
    })
  })

  test.describe('CMS-F08-S02-AC03: two saves at the same moment', () => {
    test('should let one save succeed and reject the other as a duplicate', async () => {
      const slug = `${tag}-race`
      const results = await Promise.allSettled([createPage(slug), createPage(slug)])

      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
      expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1)
    })
  })

  test.describe('CMS-F08-S02-AC01 and AC05: duplicate', () => {
    test('should reject a used slug and not add a suffix', async ({ page }) => {
      const slug = `${tag}-dup`
      await createPage(slug)
      await page.goto(CREATE_URL)
      await page.getByLabel('Title').fill(`${tag} Dup`)
      await page.getByLabel('Slug').fill(slug)
      await page.getByRole('button', { name: 'Save Draft' }).click()

      await expect(page.getByText(SLUG_IN_USE).first()).toBeVisible()
      await expect(page.getByLabel('Slug')).toHaveValue(slug)
      const payload = await getPayload({ config })
      const { totalDocs } = await payload.count({
        collection: 'pages',
        where: { slug: { like: slug } },
      })
      expect(totalDocs).toBe(1)
    })
  })

  test.describe('CMS-F08-S03: slug change of a published page', () => {
    test('should warn when the slug of a published page changes (AC01)', async ({ page }) => {
      const doc = await createPage(`${tag}-warn`, 'published')
      await page.goto(`/admin/collections/pages/${doc.id}`)
      await expect(page.getByTestId('slug-change-warning')).toHaveCount(0)

      await page.getByLabel('Slug').fill(`${tag}-warn-new`)

      await expect(page.getByTestId('slug-change-warning')).toHaveText(SLUG_CHANGE_WARNING)
    })

    test('should not warn when the slug of a draft page changes', async ({ page }) => {
      const doc = await createPage(`${tag}-nowarn`)
      await page.goto(`/admin/collections/pages/${doc.id}`)

      await page.getByLabel('Slug').fill(`${tag}-nowarn-new`)

      await expect(page.getByTestId('slug-change-warning')).toHaveCount(0)
    })

    test('should serve the new URL and return not found for the old one, with no redirect (AC02, AC03)', async ({
      page,
    }) => {
      const oldSlug = `${tag}-old`
      const newSlug = `${tag}-new`
      const doc = await createPage(oldSlug, 'published')
      expect((await page.request.get(`/${oldSlug}`)).status()).toBe(200)

      await page.goto(`/admin/collections/pages/${doc.id}`)
      await page.getByLabel('Slug').fill(newSlug)
      await page.getByRole('button', { name: 'Publish changes' }).click()

      await expect.poll(async () => (await findBySlug(newSlug))?.id).toBe(doc.id)
      await expect.poll(async () => (await page.request.get(`/${newSlug}`)).status()).toBe(200)
      const old = await page.request.get(`/${oldSlug}`, { maxRedirects: 0 })
      expect(old.status()).toBe(404)
    })
  })
})
