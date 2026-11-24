import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { SLUG_INVALID, SLUG_REQUIRED } from '../../src/lib/validation/page'
import {
  CATEGORY_NAME_MAX,
  CATEGORY_NAME_REQUIRED,
  CATEGORY_NAME_TOO_LONG,
  CATEGORY_SLUG_IN_USE,
} from '../../src/lib/validation/category'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real categories. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/categories'
const CREATE_URL = `${LIST_URL}/create`
const CATEGORIES_API = /\/api\/categories(\/|\?|$)/

const toast = (page: Page, type: 'success' | 'error' | 'loading') =>
  page.locator(`[data-sonner-toast][data-type="${type}"]`).first()

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await Promise.all([
    payload.delete({ collection: 'categories', where: { slug: { like: tag } } }),
    admin?.remove(),
  ])
})

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

async function createCategory(slug: string) {
  const payload = await getPayload({ config })
  return payload.create({ collection: 'categories', data: { name: `${tag} ${slug}`, slug } })
}

async function findBySlug(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'categories',
    where: { slug: { equals: slug } },
    limit: 1,
  })
  return docs[0]
}

async function fillAndSave(page: Page, name: string, slug: string) {
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Slug').fill(slug)
  await page.getByRole('button', { name: 'Save' }).click()
}

// Holds every save request (not reads) until the returned function is called, so the loading
// state can be checked without a fixed sleep.
async function holdSaves(page: Page) {
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(CATEGORIES_API, async (route) => {
    if (route.request().method() !== 'GET') await gate
    await route.continue()
  })
  return release
}

test.describe('signed-out access', () => {
  test('should send a signed-out visitor from the editor to the Sign In screen', async ({
    page,
  }) => {
    await page.goto(CREATE_URL)
    await expect(page).toHaveURL(/\/admin\/login/)
  })
})

test.describe('category editor', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F11-S02-AC01 and AC02: blank form with Name and Slug', () => {
    test('should open a blank form with Name and Slug when the administrator clicks Create New', async ({
      page,
    }) => {
      await page.goto(LIST_URL)
      await page
        .getByRole('link', { name: /create new/i })
        .first()
        .click()

      await expect(page).toHaveURL(/\/admin\/collections\/categories\/create/)
      await expect(page.getByLabel('Name')).toHaveValue('')
      await expect(page.getByLabel('Slug')).toHaveValue('')
    })
  })

  test.describe('CMS-F11-S02-AC03 and CMS-F11-S06-AC03: save stores the item and confirms', () => {
    test('should store the category and show a saved confirmation', async ({ page }) => {
      const slug = `${tag}-saved`
      await page.goto(CREATE_URL)

      await fillAndSave(page, `${tag} Saved`, slug)

      await expect(toast(page, 'success')).toContainText(/successfully created/i)
      await expect.poll(async () => (await findBySlug(slug))?.name).toBe(`${tag} Saved`)
    })

    test('should confirm a change when the administrator saves an existing category', async ({
      page,
    }) => {
      const doc = await createCategory(`${tag}-change`)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await page.getByLabel('Name').fill(`${tag} Changed`)
      await page.getByRole('button', { name: 'Save' }).click()

      await expect(toast(page, 'success')).toContainText(/success/i)
    })
  })

  test.describe('CMS-F11-S02-AC04: Cancel opens the list', () => {
    test('should open the list and store nothing when the administrator clicks Cancel', async ({
      page,
    }) => {
      const slug = `${tag}-cancelled`
      await page.goto(CREATE_URL)
      await page.getByLabel('Name').fill(`${tag} Cancelled`)
      await page.getByLabel('Slug').fill(slug)

      await page.getByRole('link', { name: 'Cancel' }).click()
      // Payload asks before leaving a form with unsaved changes.
      const leave = page.getByRole('button', { name: /leave anyway|confirm/i })
      if (await leave.isVisible().catch(() => false)) await leave.click()

      await expect(page).toHaveURL(new RegExp(`${LIST_URL}(\\?|$)`))
      expect(await findBySlug(slug)).toBeUndefined()
    })
  })

  test.describe('CMS-F11-S06-AC02: loading state', () => {
    test('should show a loading message and block a second save while a category is saving', async ({
      page,
    }) => {
      const doc = await createCategory(`${tag}-loading`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      const release = await holdSaves(page)
      await page.getByLabel('Name').fill(`${tag} Slow save`)

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page.getByText('Submitting...')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled()
      release()
      await expect(toast(page, 'success')).toBeVisible()
    })
  })

  test.describe('CMS-F11-S03-AC01: empty name', () => {
    test('should show a name error and store nothing when the name is empty', async ({ page }) => {
      const slug = `${tag}-no-name`
      await page.goto(CREATE_URL)

      await fillAndSave(page, '', slug)

      await expect(page.getByText(CATEGORY_NAME_REQUIRED).first()).toBeVisible()
      await expect(page).toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toBeUndefined()
    })
  })

  test.describe('CMS-F11-S03-AC02: empty or invalid slug', () => {
    test('should show a slug error when the slug is empty', async ({ page }) => {
      await page.goto(CREATE_URL)

      await fillAndSave(page, `${tag} No slug`, '')

      await expect(page.getByText(SLUG_REQUIRED).first()).toBeVisible()
      await expect(page.getByText(CATEGORY_NAME_REQUIRED)).toHaveCount(0)
    })

    for (const slug of ['My Page!', 'a/b']) {
      test(`should show a slug error for the slug "${slug}"`, async ({ page }) => {
        await page.goto(CREATE_URL)

        await fillAndSave(page, `${tag} Invalid`, slug)

        await expect(page.getByText(SLUG_INVALID).first()).toBeVisible()
        await expect(page).toHaveURL(/\/create/)
      })
    }
  })

  test.describe('CMS-F11-S03-AC03: slug already used', () => {
    test('should reject a slug used by another category with a clear message', async ({ page }) => {
      const slug = `${tag}-used`
      await createCategory(slug)
      await page.goto(CREATE_URL)

      await fillAndSave(page, `${tag} Copy`, slug)

      await expect(page.getByText(CATEGORY_SLUG_IN_USE).first()).toBeVisible()
      await expect(page).toHaveURL(/\/create/)
    })

    test('should keep the slug when the category being edited is saved again', async ({ page }) => {
      const slug = `${tag}-own`
      const doc = await createCategory(slug)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await page.getByLabel('Name').fill(`${tag} Renamed`)
      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page.getByText(CATEGORY_SLUG_IN_USE)).toHaveCount(0)
      await expect.poll(async () => (await findBySlug(slug))?.name).toBe(`${tag} Renamed`)
    })
  })

  test.describe('CMS-F11-S03-AC04: name length', () => {
    test('should save a name of 60 characters', async ({ page }) => {
      const slug = `${tag}-60`
      await page.goto(CREATE_URL)

      await fillAndSave(page, 'a'.repeat(CATEGORY_NAME_MAX), slug)

      await expect.poll(() => findBySlug(slug)).toBeDefined()
    })

    test('should reject a name of 61 characters', async ({ page }) => {
      const slug = `${tag}-61`
      await page.goto(CREATE_URL)

      await fillAndSave(page, 'a'.repeat(CATEGORY_NAME_MAX + 1), slug)

      await expect(page.getByText(CATEGORY_NAME_TOO_LONG).first()).toBeVisible()
      expect(await findBySlug(slug)).toBeUndefined()
    })
  })

  test.describe('CMS-F11-S03-AC06: corrected errors save', () => {
    test('should save after the administrator corrects the errors', async ({ page }) => {
      const slug = `${tag}-corrected`
      await page.goto(CREATE_URL)
      await fillAndSave(page, '', 'My Page!')
      await expect(page.getByText(CATEGORY_NAME_REQUIRED).first()).toBeVisible()

      await fillAndSave(page, `${tag} Corrected`, slug)

      await expect(toast(page, 'success')).toContainText(/successfully created/i)
      expect(await findBySlug(slug)).toBeDefined()
    })
  })
})
