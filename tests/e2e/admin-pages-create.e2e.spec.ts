import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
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

test.describe('signed-out access (CMS-F02-S02-AC01)', () => {
  test('should send a signed-out visitor to the Sign In screen', async ({ page }) => {
    await page.goto(CREATE_URL)
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('should deny creating a page through the API without a session', async ({ request }) => {
    const slug = `${tag}-denied`
    const response = await request.post('/api/pages', { data: { title: 'Denied', slug } })
    expect([401, 403]).toContain(response.status())
    expect(await findBySlug(slug)).toBeUndefined()
  })
})

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F02-S02-AC01: Create page opens a blank form', () => {
    test('should open a blank page form when the administrator clicks Create New', async ({
      page,
    }) => {
      await page.goto('/admin/collections/pages')
      await page
        .getByRole('link', { name: /create new/i })
        .first()
        .click()

      await expect(page).toHaveURL(/\/admin\/collections\/pages\/create/)
      await expect(page.getByLabel('Title')).toHaveValue('')
      await expect(page.getByLabel('Slug')).toHaveValue('')
    })

    test('should show a blank form even when pages already exist', async ({ page }) => {
      await createPage(`${tag}-existing`)
      await page.goto(CREATE_URL)

      await expect(page.getByLabel('Title')).toHaveValue('')
      await expect(page.getByLabel('Slug')).toHaveValue('')
    })
  })

  test.describe('CMS-F02-S02-AC02: editor has Title, Slug and Publication state', () => {
    test('should show Title and Slug marked required and the publication state actions', async ({
      page,
    }) => {
      await page.goto(CREATE_URL)

      await expect(page.getByLabel('Title')).toBeVisible()
      await expect(page.getByLabel('Slug')).toBeVisible()
      await expect(page.locator('label', { hasText: 'Title' }).getByText('*')).toBeVisible()
      await expect(page.locator('label', { hasText: 'Slug' }).getByText('*')).toBeVisible()
      // A new page has no status label yet. Payload sets the publication state with these two actions.
      await expect(page.getByRole('button', { name: 'Save Draft' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Publish changes' })).toBeVisible()
    })
  })

  test.describe('CMS-F02-S02-AC03: Save Draft stores the page as a draft', () => {
    test('should save the page as a draft when the administrator clicks Save Draft', async ({
      page,
    }) => {
      const slug = `${tag}-saved`
      await page.goto(CREATE_URL)

      await page.getByLabel('Title').fill(`${tag} Saved`)
      await page.getByLabel('Slug').fill(slug)
      await page.getByRole('button', { name: 'Save Draft' }).click()

      // After the first save Payload opens the saved page at its own URL.
      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toMatchObject({
        title: `${tag} Saved`,
        slug,
        _status: 'draft',
      })
    })

    for (const status of ['draft', 'published'] as const) {
      test(`should reject a slug already used by a ${status} page`, async () => {
        const slug = `${tag}-taken-${status}`
        await createPage(slug, status)
        const payload = await getPayload({ config })

        await expect(
          payload.create({
            collection: 'pages',
            data: { title: `${tag} Copy`, slug, _status: 'draft' },
          }),
        ).rejects.toThrow()
      })
    }
  })

  test.describe('CMS-F02-S02-AC04: editor shows read-only created and updated times', () => {
    test('should show Created and Last Modified as text on a saved page', async ({ page }) => {
      const doc = await createPage(`${tag}-times`)
      await page.goto(`/admin/collections/pages/${doc.id}`)

      await expect(page.getByText(/^Last Modified/)).toBeVisible()
      await expect(page.getByText(/^Created/)).toBeVisible()
      // Text only: nothing in the editor lets the administrator change the times.
      await expect(page.getByLabel(/created|last modified/i)).toHaveCount(0)
    })

    test('should not show the times on a new page that is not saved yet', async ({ page }) => {
      await page.goto(CREATE_URL)
      await expect(page.getByLabel('Title')).toBeVisible()
      await expect(page.getByText(/^Last Modified/)).toHaveCount(0)
    })
  })
})
