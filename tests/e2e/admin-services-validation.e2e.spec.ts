import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { SLUG_INVALID, SLUG_REQUIRED } from '../../src/lib/validation/page'
import {
  SERVICE_SLUG_IN_USE,
  SERVICE_SUMMARY_MAX,
  SERVICE_SUMMARY_REQUIRED,
  SERVICE_SUMMARY_TOO_LONG,
  SERVICE_TITLE_REQUIRED,
} from '../../src/lib/validation/service'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real services. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const CREATE_URL = '/admin/collections/services/create'

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await Promise.all([
    payload.delete({ collection: 'services', where: { slug: { like: tag } } }),
    admin?.remove(),
  ])
})

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

async function createService(slug: string) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'services',
    data: { title: `${tag} ${slug}`, slug, summary: 'A short summary.', sortOrder: 0 },
  })
}

async function findBySlug(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'services',
    where: { slug: { equals: slug } },
    limit: 1,
  })
  return docs[0]
}

async function fillAndSave(page: Page, title: string, slug: string, summary = 'A summary.') {
  await page.getByLabel('Title').fill(title)
  await page.getByLabel('Slug').fill(slug)
  await page.getByLabel('Summary').fill(summary)
  await page.getByRole('button', { name: 'Save' }).click()
}

test.describe('service editor', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await page.goto(CREATE_URL)
  })

  test.describe('CMS-F05-S03-AC01: empty title', () => {
    test('should show a title error and store nothing when the title is empty', async ({
      page,
    }) => {
      const slug = `${tag}-no-title`
      await fillAndSave(page, '', slug)

      await expect(page.getByText(SERVICE_TITLE_REQUIRED).first()).toBeVisible()
      await expect(page).toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toBeUndefined()
    })
  })

  test.describe('CMS-F05-S03-AC02: empty or invalid slug', () => {
    test('should show a slug error when the slug is empty', async ({ page }) => {
      await fillAndSave(page, `${tag} No slug`, '')

      await expect(page.getByText(SLUG_REQUIRED).first()).toBeVisible()
      await expect(page.getByText(SERVICE_TITLE_REQUIRED)).toHaveCount(0)
      await expect(page).toHaveURL(/\/create/)
    })

    test('should show a slug error for a slug with a symbol', async ({ page }) => {
      await fillAndSave(page, `${tag} Symbol`, 'My Page!')

      await expect(page.getByText(SLUG_INVALID).first()).toBeVisible()
      await expect(page).toHaveURL(/\/create/)
    })

    test('should show a slug error for a slug with a slash', async ({ page }) => {
      await fillAndSave(page, `${tag} Slash`, 'a/b')

      await expect(page.getByText(SLUG_INVALID).first()).toBeVisible()
      await expect(page).toHaveURL(/\/create/)
    })
  })

  test.describe('CMS-F05-S03-AC03: slug already used', () => {
    test('should reject a slug used by another service with a clear message', async ({ page }) => {
      const slug = `${tag}-used`
      await createService(slug)

      await fillAndSave(page, `${tag} Copy`, slug)

      await expect(page.getByText(SERVICE_SLUG_IN_USE).first()).toBeVisible()
      await expect(page).toHaveURL(/\/create/)
    })

    test('should keep the slug when the service being edited is saved again', async ({ page }) => {
      const slug = `${tag}-own`
      const doc = await createService(slug)
      await page.goto(`/admin/collections/services/${doc.id}`)

      await page.getByLabel('Title').fill(`${tag} Renamed`)
      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page.getByText(SERVICE_SLUG_IN_USE)).toHaveCount(0)
      await expect.poll(async () => (await findBySlug(slug))?.title).toBe(`${tag} Renamed`)
    })

    test('should reject an edit that takes the slug of another service', async ({ page }) => {
      const taken = `${tag}-taken`
      await createService(taken)
      const doc = await createService(`${tag}-mine`)
      await page.goto(`/admin/collections/services/${doc.id}`)

      await page.getByLabel('Slug').fill(taken)
      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page.getByText(SERVICE_SLUG_IN_USE).first()).toBeVisible()
    })
  })

  test.describe('CMS-F05-S03-AC04: summary breaks its rule', () => {
    test('should show a summary error when the summary is empty', async ({ page }) => {
      await fillAndSave(page, `${tag} Empty`, `${tag}-empty-summary`, '')

      await expect(page.getByText(SERVICE_SUMMARY_REQUIRED).first()).toBeVisible()
      expect(await findBySlug(`${tag}-empty-summary`)).toBeUndefined()
    })
  })

  test.describe('CMS-F05-S03-AC05: summary is required, at most 300 characters', () => {
    test('should save a summary of exactly 300 characters', async ({ page }) => {
      const slug = `${tag}-limit`
      await fillAndSave(page, `${tag} Limit`, slug, 'a'.repeat(SERVICE_SUMMARY_MAX))

      await expect(page).not.toHaveURL(/\/create/)
      expect((await findBySlug(slug))?.summary).toHaveLength(SERVICE_SUMMARY_MAX)
    })

    test('should reject a summary of 301 characters', async ({ page }) => {
      const slug = `${tag}-over`
      await fillAndSave(page, `${tag} Over`, slug, 'a'.repeat(SERVICE_SUMMARY_MAX + 1))

      await expect(page.getByText(SERVICE_SUMMARY_TOO_LONG).first()).toBeVisible()
      expect(await findBySlug(slug)).toBeUndefined()
    })
  })

  test.describe('CMS-F05-S03-AC07: correct the errors and save again', () => {
    test('should save the service after the administrator fixes every error', async ({ page }) => {
      const slug = `${tag}-fixed`
      await fillAndSave(page, '', 'My Page!', '')
      await expect(page.getByText(SERVICE_TITLE_REQUIRED).first()).toBeVisible()
      await expect(page.getByText(SLUG_INVALID).first()).toBeVisible()
      await expect(page.getByText(SERVICE_SUMMARY_REQUIRED).first()).toBeVisible()

      await fillAndSave(page, `${tag} Fixed`, slug)

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toMatchObject({ title: `${tag} Fixed` })
    })

    test('should save after a used slug is replaced with a free one', async ({ page }) => {
      const used = `${tag}-first`
      await createService(used)
      await fillAndSave(page, `${tag} Second`, used)
      await expect(page.getByText(SERVICE_SLUG_IN_USE).first()).toBeVisible()

      await fillAndSave(page, `${tag} Second`, `${tag}-second`)

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(`${tag}-second`)).toBeDefined()
    })
  })
})

// These go straight to the API, so they do not open the editor.
test.describe('CMS-F05-S03-AC06: rules are checked on the server', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  const valid = (slug: string) => ({
    title: `${tag} API`,
    slug: `${tag}-${slug}`,
    summary: 'A summary.',
    sortOrder: 0,
  })

  const post = (page: Page, data: Record<string, unknown>) =>
    page.request.post('/api/services', { data })

  test('should reject an empty title', async ({ page }) => {
    const response = await post(page, { ...valid('api-title'), title: '' })
    expect(response.status()).toBe(400)
    expect(JSON.stringify(await response.json())).toContain(SERVICE_TITLE_REQUIRED)
    expect(await findBySlug(`${tag}-api-title`)).toBeUndefined()
  })

  test('should reject an invalid slug', async ({ page }) => {
    const response = await post(page, { ...valid('x'), slug: 'a/b' })
    expect(response.status()).toBe(400)
    expect(JSON.stringify(await response.json())).toContain(SLUG_INVALID)
  })

  test('should reject a used slug', async ({ page }) => {
    const data = valid('api-used')
    await createService(data.slug)
    const response = await post(page, data)
    expect(response.status()).toBe(400)
    expect(JSON.stringify(await response.json())).toContain(SERVICE_SLUG_IN_USE)
  })

  test('should reject an empty summary', async ({ page }) => {
    const response = await post(page, { ...valid('api-summary'), summary: '' })
    expect(response.status()).toBe(400)
    expect(JSON.stringify(await response.json())).toContain(SERVICE_SUMMARY_REQUIRED)
  })

  test('should reject a summary of 301 characters and accept 300', async ({ page }) => {
    const over = await post(page, {
      ...valid('api-over'),
      summary: 'a'.repeat(SERVICE_SUMMARY_MAX + 1),
    })
    expect(over.status()).toBe(400)
    expect(JSON.stringify(await over.json())).toContain(SERVICE_SUMMARY_TOO_LONG)

    const limit = await post(page, {
      ...valid('api-limit'),
      summary: 'a'.repeat(SERVICE_SUMMARY_MAX),
    })
    expect(limit.status()).toBe(201)
  })

  test('should reject an update that breaks a rule', async ({ page }) => {
    const doc = await createService(`${tag}-api-patch`)
    const response = await page.request.patch(`/api/services/${doc.id}`, {
      data: { summary: '' },
    })
    expect(response.status()).toBe(400)
  })

  test('should deny a request without a session', async ({ request }) => {
    const response = await request.post('/api/services', { data: valid('no-session') })
    expect([401, 403]).toContain(response.status())
  })
})
