import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real pages. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/pages'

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

async function createPage(slug: string, status: 'draft' | 'published' = 'published') {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: { title: `${tag} ${slug}`, slug, _status: status },
  })
}

async function exists(slug: string) {
  const payload = await getPayload({ config })
  const { totalDocs } = await payload.count({
    collection: 'pages',
    where: { slug: { equals: slug } },
  })
  return totalDocs > 0
}

// Delete sits in the "..." menu of the editor and asks for a confirmation.
async function openDeleteDialog(page: Page) {
  await page.locator('.doc-controls__popup .popup-button').click()
  await page.locator('#action-delete').click()
}

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('should delete the page only after the administrator confirms (CMS-F02-S07-AC01)', async ({
    page,
  }) => {
    const slug = `${tag}-confirm`
    const doc = await createPage(slug)
    await page.goto(`${LIST_URL}/${doc.id}`)

    await openDeleteDialog(page)
    await expect(page.locator('#confirm-action')).toBeVisible()
    expect(await exists(slug)).toBe(true)

    await page.locator('#confirm-action').click()

    await expect.poll(() => exists(slug)).toBe(false)
  })

  test('should delete a draft page that was never published (CMS-F02-S07-AC01)', async ({
    page,
  }) => {
    const slug = `${tag}-draft`
    const doc = await createPage(slug, 'draft')
    await page.goto(`${LIST_URL}/${doc.id}`)

    await openDeleteDialog(page)
    await page.locator('#confirm-action').click()

    await expect.poll(() => exists(slug)).toBe(false)
  })

  test('should keep the page when the administrator cancels (CMS-F02-S07-AC02)', async ({
    page,
  }) => {
    const slug = `${tag}-cancel`
    const doc = await createPage(slug)
    await page.goto(`${LIST_URL}/${doc.id}`)

    await openDeleteDialog(page)
    await page.locator('#confirm-cancel').click()

    await expect(page.locator('#confirm-action')).toBeHidden()
    expect(await exists(slug)).toBe(true)
    await expect(page).toHaveURL(new RegExp(`${LIST_URL}/${doc.id}`))
  })

  test('should not list the page after it is deleted (CMS-F02-S07-AC03)', async ({ page }) => {
    const slug = `${tag}-listed`
    const doc = await createPage(slug)
    await page.goto(`${LIST_URL}/${doc.id}`)

    await openDeleteDialog(page)
    await page.locator('#confirm-action').click()
    await expect.poll(() => exists(slug)).toBe(false)

    await page.goto(`${LIST_URL}?limit=100&search=${tag}`)
    await expect(page.locator('table tbody tr', { hasText: slug })).toHaveCount(0)
  })

  test('should delete only the selected pages from the list (CMS-F02-S07-AC03)', async ({
    page,
  }) => {
    const goneSlug = `${tag}-bulk-gone`
    const keptSlug = `${tag}-bulk-kept`
    await Promise.all([createPage(goneSlug), createPage(keptSlug)])
    await page.goto(`${LIST_URL}?limit=100&search=${tag}-bulk`)

    await page.locator('table tbody tr', { hasText: goneSlug }).getByRole('checkbox').check()
    await page.locator('.list-selection').getByRole('button', { name: 'Delete' }).click()
    await page.locator('#confirm-action').click()

    await expect.poll(() => exists(goneSlug)).toBe(false)
    expect(await exists(keptSlug)).toBe(true)
  })

  test('should show a not-found page to a visitor who follows the deleted link (CMS-F02-S07-AC04)', async ({
    page,
    request,
  }) => {
    const slug = `${tag}-link`
    const otherSlug = `${tag}-link-other`
    const doc = await createPage(slug)
    await createPage(otherSlug)
    expect((await request.get(`/${slug}`)).status()).toBe(200)
    await page.goto(`${LIST_URL}/${doc.id}`)

    await openDeleteDialog(page)
    await page.locator('#confirm-action').click()
    await expect.poll(() => exists(slug)).toBe(false)

    await expect.poll(async () => (await request.get(`/${slug}`)).status()).toBe(404)
    await expect
      .poll(async () => (await request.get('/sitemap.xml')).text())
      .not.toContain(`/${slug}<`)
    expect((await request.get(`/${otherSlug}`)).status()).toBe(200)
  })

  test('should remove the page and its versions for good, with no trash (CMS-F02-S07-AC05)', async ({
    page,
  }) => {
    const slug = `${tag}-forever`
    const doc = await createPage(slug)
    const payload = await getPayload({ config })
    await page.goto(`${LIST_URL}/${doc.id}`)

    await openDeleteDialog(page)
    await expect(page.locator('#delete-forever')).toHaveCount(0)
    await page.locator('#confirm-action').click()
    await expect.poll(() => exists(slug)).toBe(false)

    const { totalDocs: versions } = await payload.countVersions({
      collection: 'pages',
      where: { parent: { equals: doc.id } },
    })
    expect(versions).toBe(0)
  })
})
