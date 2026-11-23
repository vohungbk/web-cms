import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real pages. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/pages'
const CREATE_URL = `${LIST_URL}/create`
const SAVE_DRAFT = 'Save Draft'
const PUBLISH = 'Publish changes'
const PAGES_API = '**/api/pages/**'

const toast = (page: Page, type: 'success' | 'error' | 'loading') =>
  page.locator(`[data-sonner-toast][data-type="${type}"]`).first()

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

async function titleOf(id: number | string) {
  const payload = await getPayload({ config })
  return (await payload.findByID({ collection: 'pages', id, draft: true })).title
}

// Holds every save request (not reads) until the returned function is called, so the loading
// state can be checked without a fixed sleep.
async function holdSaves(page: Page) {
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(PAGES_API, async (route) => {
    if (route.request().method() !== 'GET') await gate
    await route.continue()
  })
  return release
}

test.describe('signed-out access (CMS-F02-S11-AC05)', () => {
  test('should send a signed-out visitor from the page list to the Sign In screen', async ({
    page,
  }) => {
    await page.goto(LIST_URL)
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('should send a signed-out visitor from an editor to the Sign In screen', async ({
    page,
  }) => {
    const doc = await createPage(`${tag}-signed-out`)
    await page.goto(`${LIST_URL}/${doc.id}`)
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('should send a visitor with an invalid session cookie to the Sign In screen', async ({
    page,
    baseURL,
  }) => {
    await page
      .context()
      .addCookies([{ name: 'payload-token', value: 'not-a-valid-token', url: baseURL! }])

    await page.goto(LIST_URL)

    await expect(page).toHaveURL(/\/admin\/login/)
  })
})

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F02-S11-AC01: empty state', () => {
    test('should show the empty state with a Create button when no page is listed', async ({
      page,
    }) => {
      await page.goto(`${LIST_URL}?search=${tag}-nothing-matches`)

      await expect(page.getByText('No Pages found')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Create new Page' }).first()).toBeVisible()
    })

    test('should not show the empty state when a page is listed', async ({ page }) => {
      await createPage(`${tag}-listed`)

      await page.goto(`${LIST_URL}?search=${tag}-listed`)

      await expect(page.locator('table tbody tr', { hasText: `${tag}-listed` })).toBeVisible()
      await expect(page.getByText('No Pages found')).toHaveCount(0)
    })
  })

  test.describe('CMS-F02-S11-AC02: loading state', () => {
    test('should show a loading message and block a second save while a draft is saving', async ({
      page,
    }) => {
      const doc = await createPage(`${tag}-loading-save`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      const release = await holdSaves(page)
      await page.getByLabel('Title').fill(`${tag} Slow save`)

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page.getByText('Submitting...')).toBeVisible()
      await expect(page.getByRole('button', { name: SAVE_DRAFT })).toBeDisabled()
      release()
      await expect(toast(page, 'success')).toBeVisible()
    })

    test('should show a loading message and block a second publish while a page is publishing', async ({
      page,
    }) => {
      const doc = await createPage(`${tag}-loading-publish`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      const release = await holdSaves(page)

      await page.getByRole('button', { name: PUBLISH }).click()

      await expect(page.getByText('Submitting...')).toBeVisible()
      await expect(page.getByRole('button', { name: PUBLISH })).toBeDisabled()
      release()
      await expect(toast(page, 'success')).toBeVisible()
    })
  })

  test.describe('CMS-F02-S11-AC03: success confirmation', () => {
    test('should confirm a new page when the administrator saves a draft', async ({ page }) => {
      await page.goto(CREATE_URL)
      await page.getByLabel('Title').fill(`${tag} New`)
      await page.getByLabel('Slug').fill(`${tag}-new`)

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(toast(page, 'success')).toContainText(/successfully created/i)
    })

    test('should confirm a change when the administrator saves an existing page', async ({
      page,
    }) => {
      const doc = await createPage(`${tag}-update`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.getByLabel('Title').fill(`${tag} Changed`)

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(toast(page, 'success')).toContainText(/success/i)
      await expect.poll(() => titleOf(doc.id)).toBe(`${tag} Changed`)
    })

    test('should confirm when the administrator publishes a page', async ({ page }) => {
      const doc = await createPage(`${tag}-publish`)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await page.getByRole('button', { name: PUBLISH }).click()

      await expect(toast(page, 'success')).toContainText(/success/i)
      await expect(page.locator('.status__value')).toHaveText('Published')
    })
  })

  test.describe('CMS-F02-S11-AC04: error message', () => {
    test('should show an error and keep the old title when the server fails', async ({ page }) => {
      const doc = await createPage(`${tag}-error-500`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.route(PAGES_API, (route) =>
        route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ errors: [{ message: 'Something went wrong.' }] }),
        }),
      )
      await page.getByLabel('Title').fill(`${tag} Lost`)

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(toast(page, 'error')).toBeVisible()
      expect(await titleOf(doc.id)).toBe(doc.title)
    })

    test('should show an error when the connection drops during a save', async ({ page }) => {
      const doc = await createPage(`${tag}-error-network`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.route(PAGES_API, (route) => route.abort())
      await page.getByLabel('Title').fill(`${tag} Lost`)

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(toast(page, 'error')).toBeVisible()
      expect(await titleOf(doc.id)).toBe(doc.title)
    })

    test('should let the administrator save again after an error', async ({ page }) => {
      const doc = await createPage(`${tag}-error-retry`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.route(PAGES_API, (route) => route.abort())
      await page.getByLabel('Title').fill(`${tag} Retry`)
      await page.getByRole('button', { name: SAVE_DRAFT }).click()
      await expect(toast(page, 'error')).toBeVisible()
      await page.unroute(PAGES_API)

      await expect(page.getByRole('button', { name: SAVE_DRAFT })).toBeEnabled()
      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(toast(page, 'success')).toBeVisible()
      await expect.poll(() => titleOf(doc.id)).toBe(`${tag} Retry`)
    })
  })
})
