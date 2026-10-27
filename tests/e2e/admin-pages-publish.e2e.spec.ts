import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { SLUG_INVALID } from '../../src/lib/validation/page'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real pages. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/pages'
const PUBLISH = 'Publish changes'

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

async function createPage(slug: string, status: 'draft' | 'published', title = `${tag} ${slug}`) {
  const payload = await getPayload({ config })
  return payload.create({ collection: 'pages', data: { title, slug, _status: status } })
}

async function statusOf(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    draft: true,
    limit: 1,
  })
  return docs[0]?._status
}

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('should set the page to Published when the administrator clicks Publish (CMS-F02-S05-AC01)', async ({
    page,
  }) => {
    const slug = `${tag}-publish`
    const doc = await createPage(slug, 'draft')
    await page.goto(`${LIST_URL}/${doc.id}`)

    await page.getByRole('button', { name: PUBLISH }).click()

    await expect.poll(() => statusOf(slug)).toBe('published')
  })

  test('should publish a page that has only a title and a slug (CMS-F02-S05-AC05)', async ({
    page,
  }) => {
    const slug = `${tag}-no-blocks`
    const doc = await createPage(slug, 'draft')
    await page.goto(`${LIST_URL}/${doc.id}`)

    await page.getByRole('button', { name: PUBLISH }).click()

    await expect.poll(() => statusOf(slug)).toBe('published')
  })

  test('should keep the page a draft and show an error when the request fails (CMS-F02-S05-AC04)', async ({
    page,
  }) => {
    const slug = `${tag}-network`
    const doc = await createPage(slug, 'draft')
    await page.goto(`${LIST_URL}/${doc.id}`)
    await page.route('**/api/pages/**', (route) => route.abort())

    await page.getByRole('button', { name: PUBLISH }).click()

    await expect(page.locator('[data-sonner-toast][data-type="error"]').first()).toBeVisible()
    expect(await statusOf(slug)).toBe('draft')
  })

  test('should keep the page a draft when the slug is invalid (CMS-F02-S05-AC04)', async ({
    page,
  }) => {
    const slug = `${tag}-invalid`
    const doc = await createPage(slug, 'draft')
    await page.goto(`${LIST_URL}/${doc.id}`)
    await page.getByLabel('Slug').fill('Not A Slug!')

    await page.getByRole('button', { name: PUBLISH }).click()

    await expect(page.getByText(SLUG_INVALID).first()).toBeVisible()
    expect(await statusOf(slug)).toBe('draft')
  })

  test('should show the change on the public page after the administrator publishes again (CMS-F02-S05-AC06)', async ({
    page,
    browser,
  }) => {
    const slug = `${tag}-refresh`
    const doc = await createPage(slug, 'published', `${tag} Before`)
    const visitor = await browser.newContext()
    await page.goto(`${LIST_URL}/${doc.id}`)

    await page.getByLabel('Title').fill(`${tag} After`)
    await page.getByRole('button', { name: PUBLISH }).click()

    // The ticket allows 60 seconds. Poll up to that limit instead of waiting it out.
    await expect
      .poll(async () => (await visitor.request.get(`/${slug}`)).text(), { timeout: 60_000 })
      .toContain(`${tag} After`)
    await visitor.close()
  })
})

test.describe('visitor', () => {
  test('should show a published page at its URL (CMS-F02-S05-AC02)', async ({ page }) => {
    const slug = `${tag}-live`
    await createPage(slug, 'published', `${tag} Live page`)

    await page.goto(`/${slug}`)

    await expect(page.getByRole('heading', { level: 1, name: `${tag} Live page` })).toBeVisible()
  })

  test('should get not found for a draft page (CMS-F02-S05-AC02)', async ({ request }) => {
    const slug = `${tag}-hidden`
    await createPage(slug, 'draft')

    expect((await request.get(`/${slug}`)).status()).toBe(404)
  })

  test('should get not found for a slug that does not exist (CMS-F02-S05-AC02)', async ({
    request,
  }) => {
    expect((await request.get(`/${tag}-missing`)).status()).toBe(404)
  })

  test('should list a published page and skip a draft in the sitemap (CMS-F02-S05-AC03)', async ({
    request,
  }) => {
    await createPage(`${tag}-map-live`, 'published')
    await createPage(`${tag}-map-draft`, 'draft')

    const response = await request.get('/sitemap.xml')
    const xml = await response.text()

    expect(response).toBeOK()
    expect(xml).toContain(`/${tag}-map-live</loc>`)
    expect(xml).not.toContain(`/${tag}-map-draft`)
  })

  test('should drop a page from the sitemap when it is unpublished (CMS-F02-S05-AC03)', async ({
    request,
  }) => {
    const slug = `${tag}-map-unpublish`
    const doc = await createPage(slug, 'published')
    const payload = await getPayload({ config })
    await payload.update({ collection: 'pages', id: doc.id, data: { _status: 'draft' } })

    await expect
      .poll(async () => (await request.get('/sitemap.xml')).text(), { timeout: 60_000 })
      .not.toContain(`/${slug}`)
  })
})
