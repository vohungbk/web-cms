import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import {
  SLUG_INVALID,
  SLUG_IN_USE,
  SLUG_REQUIRED,
  TITLE_REQUIRED,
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

async function fillAndSave(page: Page, title: string, slug: string) {
  await page.getByLabel('Title').fill(title)
  await page.getByLabel('Slug').fill(slug)
  await page.getByRole('button', { name: 'Save Draft' }).click()
}

test.describe('page editor', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await page.goto(CREATE_URL)
  })

  test.describe('CMS-F02-S03-AC01 and AC02: empty title and slug', () => {
    test('should show a title error and a slug error when both are empty', async ({ page }) => {
      await page.getByRole('button', { name: 'Save Draft' }).click()

      await expect(page.getByText(TITLE_REQUIRED).first()).toBeVisible()
      await expect(page.getByText(SLUG_REQUIRED).first()).toBeVisible()
      await expect(page).toHaveURL(/\/create/)
    })

    test('should show only the slug error when only the slug is empty', async ({ page }) => {
      await fillAndSave(page, `${tag} No slug`, '')

      await expect(page.getByText(SLUG_REQUIRED).first()).toBeVisible()
      await expect(page.getByText(TITLE_REQUIRED)).toHaveCount(0)
    })
  })

  test.describe('CMS-F02-S03-AC03: invalid slug format', () => {
    // The format rules are unit-tested; one slug here proves the error is wired to the field.
    test('should show a slug error for a slug with capitals, a space and a symbol', async ({
      page,
    }) => {
      await fillAndSave(page, `${tag} Format`, 'My Page!')

      await expect(page.getByText(SLUG_INVALID).first()).toBeVisible()
      await expect(page).toHaveURL(/\/create/)
    })
  })

  test.describe('CMS-F02-S03-AC04: slug already used', () => {
    for (const status of ['draft', 'published'] as const) {
      test(`should reject a slug used by a ${status} page with a clear message`, async ({
        page,
      }) => {
        const slug = `${tag}-used-${status}`
        await createPage(slug, status)

        await fillAndSave(page, `${tag} Copy`, slug)

        await expect(page.getByText(SLUG_IN_USE).first()).toBeVisible()
        await expect(page).toHaveURL(/\/create/)
      })
    }

    test('should keep the slug when the page being edited is saved again', async ({ page }) => {
      const slug = `${tag}-own`
      const doc = await createPage(slug)
      await page.goto(`/admin/collections/pages/${doc.id}`)

      await page.getByLabel('Title').fill(`${tag} Renamed`)
      await page.getByRole('button', { name: 'Save Draft' }).click()

      await expect(page.getByText(SLUG_IN_USE)).toHaveCount(0)
      await expect.poll(async () => (await findBySlug(slug))?.title).toBe(`${tag} Renamed`)
    })
  })

  test.describe('CMS-F02-S03-AC06: correct the error and save again', () => {
    test('should save the page after the administrator fixes the errors', async ({ page }) => {
      const slug = `${tag}-fixed`
      await fillAndSave(page, '', 'My Page!')
      await expect(page.getByText(TITLE_REQUIRED).first()).toBeVisible()
      await expect(page.getByText(SLUG_INVALID).first()).toBeVisible()

      await fillAndSave(page, `${tag} Fixed`, slug)

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toMatchObject({ title: `${tag} Fixed`, _status: 'draft' })
    })

    test('should save a page after a used slug is replaced with a free one', async ({ page }) => {
      const used = `${tag}-first`
      await createPage(used)
      await fillAndSave(page, `${tag} Second`, used)
      await expect(page.getByText(SLUG_IN_USE).first()).toBeVisible()

      await fillAndSave(page, `${tag} Second`, `${tag}-second`)

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(`${tag}-second`)).toBeDefined()
    })
  })
})

// These go straight to the API, so they do not open the editor.
test.describe('CMS-F02-S03-AC05: rules are checked on the server', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  const post = (page: Page, data: Record<string, unknown>) =>
    page.request.post('/api/pages', { data })

  test('should reject an empty title', async ({ page }) => {
    const response = await post(page, { title: '', slug: `${tag}-api-title` })
    expect(response.status()).toBe(400)
    expect(await findBySlug(`${tag}-api-title`)).toBeUndefined()
  })

  test('should reject an invalid slug', async ({ page }) => {
    const response = await post(page, { title: `${tag} API`, slug: 'My Page!' })
    expect(response.status()).toBe(400)
    expect(JSON.stringify(await response.json())).toContain(SLUG_INVALID)
  })

  test('should reject an invalid draft', async ({ page }) => {
    const response = await post(page, { title: '', slug: 'My Page!', _status: 'draft' })
    expect(response.status()).toBe(400)
  })

  test('should reject a used slug', async ({ page }) => {
    const slug = `${tag}-api-used`
    await createPage(slug)
    const response = await post(page, { title: `${tag} API copy`, slug })
    expect(response.status()).toBe(400)
    expect(JSON.stringify(await response.json())).toContain(SLUG_IN_USE)
  })

  test('should accept a valid page', async ({ page }) => {
    const response = await post(page, { title: `${tag} API ok`, slug: `${tag}-api-ok` })
    expect(response.status()).toBe(201)
  })

  test('should deny a request without a session', async ({ request }) => {
    const response = await request.post('/api/pages', {
      data: { title: `${tag} no session`, slug: `${tag}-no-session` },
    })
    expect([401, 403]).toContain(response.status())
  })
})
