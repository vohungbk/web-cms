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

async function createPage(slug: string, title = `${tag} ${slug}`) {
  const payload = await getPayload({ config })
  return payload.create({ collection: 'pages', data: { title, slug, _status: 'draft' } })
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

test.describe('signed-out access (CMS-F02-S04-AC01)', () => {
  test('should send a signed-out visitor to the Sign In screen', async ({ page }) => {
    const doc = await createPage(`${tag}-signed-out`)
    await page.goto(`${LIST_URL}/${doc.id}`)
    await expect(page).toHaveURL(/\/admin\/login/)
  })
})

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F02-S04-AC01: opening a page shows its saved values', () => {
    test('should show the saved title and slug when the administrator clicks the page', async ({
      page,
    }) => {
      const slug = `${tag}-open`
      await createPage(slug, `${tag} Open me`)

      await page.goto(`${LIST_URL}?search=${tag}`)
      await page.getByRole('link', { name: `${tag} Open me` }).click()

      await expect(page).toHaveURL(/\/admin\/collections\/pages\/\d+/)
      await expect(page.getByLabel('Title')).toHaveValue(`${tag} Open me`)
      await expect(page.getByLabel('Slug')).toHaveValue(slug)
    })

    test('should send the administrator to the list for an id that does not exist', async ({
      page,
    }) => {
      await page.goto(`${LIST_URL}/999999999`)

      await expect(page.getByText(/could not be found/i)).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Pages', level: 1 })).toBeVisible()
    })
  })

  test.describe('CMS-F02-S04-AC03: saving stores the changes', () => {
    test('should store the new title when the administrator saves', async ({ page }) => {
      const slug = `${tag}-edit`
      const doc = await createPage(slug)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await page.getByLabel('Title').fill(`${tag} Changed`)
      await page.getByRole('button', { name: 'Save Draft' }).click()

      await expect.poll(async () => (await findBySlug(slug))?.title).toBe(`${tag} Changed`)
    })

    test('should store a new slug when the administrator changes it', async ({ page }) => {
      const doc = await createPage(`${tag}-old-slug`)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await page.getByLabel('Slug').fill(`${tag}-new-slug`)
      await page.getByRole('button', { name: 'Save Draft' }).click()

      await expect.poll(async () => Boolean(await findBySlug(`${tag}-new-slug`))).toBe(true)
      expect(await findBySlug(`${tag}-old-slug`)).toBeUndefined()
    })
  })

  test.describe('CMS-F02-S04-AC04: Cancel opens the Page List', () => {
    test('should open the Page List when the administrator clicks Cancel', async ({ page }) => {
      const doc = await createPage(`${tag}-cancel`)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await page.getByRole('link', { name: 'Cancel' }).click()

      await expect(page).toHaveURL(/\/admin\/collections\/pages(\?.*)?$/)
      await expect(page.getByRole('heading', { name: 'Pages', level: 1 })).toBeVisible()
    })

    test('should ask before leaving when there are unsaved changes and stay if asked', async ({
      page,
    }) => {
      const doc = await createPage(`${tag}-cancel-unsaved`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.getByLabel('Title').fill(`${tag} Edited`)

      await page.getByRole('link', { name: 'Cancel' }).click()
      await page.getByRole('button', { name: 'Stay on this page' }).click()

      await expect(page).toHaveURL(new RegExp(`/pages/${doc.id}`))
      await expect(page.getByLabel('Title')).toHaveValue(`${tag} Edited`)
    })

    test('should leave without saving when the administrator confirms', async ({ page }) => {
      const slug = `${tag}-cancel-leave`
      const doc = await createPage(slug, `${tag} Before`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.getByLabel('Title').fill(`${tag} After`)

      await page.getByRole('link', { name: 'Cancel' }).click()
      await page.getByRole('button', { name: 'Leave anyway' }).click()

      await expect(page).toHaveURL(/\/admin\/collections\/pages(\?.*)?$/)
      expect((await findBySlug(slug))?.title).toBe(`${tag} Before`)
    })
  })
})
