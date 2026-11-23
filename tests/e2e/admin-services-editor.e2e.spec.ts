import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real services. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/services'
const CREATE_URL = `${LIST_URL}/create`
const SERVICES_API = /\/api\/services(\/|\?|$)/

const toast = (page: Page, type: 'success' | 'error' | 'loading') =>
  page.locator(`[data-sonner-toast][data-type="${type}"]`).first()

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

async function createService(
  slug: string,
  extra: { sortOrder?: number; isFeatured?: boolean } = {},
) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'services',
    data: { title: `${tag} ${slug}`, slug, summary: 'A short summary.', sortOrder: 0, ...extra },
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

async function fillForm(page: Page, slug: string, summary = 'A short summary.') {
  await page.getByLabel('Title').fill(`${tag} ${slug}`)
  await page.getByLabel('Slug').fill(slug)
  await page.getByLabel('Summary').fill(summary)
}

// Holds every save request (not reads) until the returned function is called, so the loading
// state can be checked without a fixed sleep.
async function holdSaves(page: Page) {
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(SERVICES_API, async (route) => {
    if (route.request().method() !== 'GET') await gate
    await route.continue()
  })
  return release
}

// Delete sits in the "..." menu of the editor and asks for a confirmation.
async function openDeleteDialog(page: Page) {
  await page.locator('.doc-controls__popup .popup-button').click()
  await page.locator('#action-delete').click()
}

test.describe('signed-out access', () => {
  test('should send a signed-out visitor from the editor to the Sign In screen', async ({
    page,
  }) => {
    await page.goto(CREATE_URL)
    await expect(page).toHaveURL(/\/admin\/login/)
  })
})

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F05-S02-AC01: Create service opens a blank form', () => {
    test('should open a blank service form when the administrator clicks Create New', async ({
      page,
    }) => {
      await page.goto(LIST_URL)
      await page
        .getByRole('link', { name: /create new/i })
        .first()
        .click()

      await expect(page).toHaveURL(/\/admin\/collections\/services\/create/)
      await expect(page.getByLabel('Title')).toHaveValue('')
      await expect(page.getByLabel('Slug')).toHaveValue('')
      await expect(page.getByLabel('Summary')).toHaveValue('')
    })

    test('should show a blank form even when services already exist', async ({ page }) => {
      await createService(`${tag}-existing`)
      await page.goto(CREATE_URL)

      await expect(page.getByLabel('Title')).toHaveValue('')
    })

    test('should start with sort order 0 and the featured flag unchecked', async ({ page }) => {
      await page.goto(CREATE_URL)

      await expect(page.getByLabel('Sort order')).toHaveValue('0')
      await expect(page.locator('#field-isFeatured')).not.toBeChecked()
    })
  })

  test.describe('CMS-F05-S02-AC02: editor has Title, Slug, Summary and Description', () => {
    test('should show the four fields, with Title, Slug and Summary marked required', async ({
      page,
    }) => {
      await page.goto(CREATE_URL)

      await expect(page.getByLabel('Title')).toBeVisible()
      await expect(page.getByLabel('Slug')).toBeVisible()
      await expect(page.getByLabel('Summary')).toBeVisible()
      await expect(page.locator('label', { hasText: 'Description' })).toBeVisible()
      for (const name of ['Title', 'Slug', 'Summary']) {
        await expect(page.locator('label', { hasText: name }).getByText('*')).toBeVisible()
      }
    })

    test('should convert a typed slug to lowercase with hyphens', async ({ page }) => {
      await page.goto(CREATE_URL)
      await page.getByLabel('Slug').fill('My Service')

      await expect(page.getByLabel('Slug')).toHaveValue('my-service')
    })
  })

  test.describe('CMS-F05-S02-AC03: save stores the service', () => {
    test('should store the service when the administrator saves valid values', async ({ page }) => {
      const slug = `${tag}-saved`
      await page.goto(CREATE_URL)
      await fillForm(page, slug)
      await page.getByLabel('Sort order').fill('4')
      await page.locator('#field-isFeatured').check()

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toMatchObject({
        title: `${tag} ${slug}`,
        summary: 'A short summary.',
        sortOrder: 4,
        isFeatured: true,
      })
    })

    test('should show an error and store nothing when the summary is empty', async ({ page }) => {
      const slug = `${tag}-no-summary`
      await page.goto(CREATE_URL)
      await fillForm(page, slug, '')

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page.getByText('Summary is required.')).toBeVisible()
      expect(await findBySlug(slug)).toBeUndefined()
    })

    test('should show an error and store nothing when the summary is over 300 characters', async ({
      page,
    }) => {
      const slug = `${tag}-long-summary`
      await page.goto(CREATE_URL)
      await fillForm(page, slug, 'a'.repeat(301))

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page.getByText(/at most 300 characters/)).toBeVisible()
      expect(await findBySlug(slug)).toBeUndefined()
    })

    test('should show an error when the slug is already used by another service', async ({
      page,
    }) => {
      const slug = `${tag}-taken`
      await createService(slug)
      await page.goto(CREATE_URL)
      await fillForm(page, slug)

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page.getByText(/already used by another service/)).toBeVisible()
    })

    test('should show an error when the slug has a slash', async ({ page }) => {
      await page.goto(CREATE_URL)
      await fillForm(page, 'a/b')

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page.getByText(/lowercase letters, numbers and single hyphens/)).toBeVisible()
    })
  })

  test.describe('CMS-F05-S07-AC01: editor shows the saved values', () => {
    test('should show the saved values when the administrator opens a service', async ({
      page,
    }) => {
      const doc = await createService(`${tag}-open`, { sortOrder: 7, isFeatured: true })
      await page.goto(`${LIST_URL}?search=${tag}-open`)

      await page
        .locator('table tbody tr', { hasText: `${tag}-open` })
        .getByRole('link')
        .first()
        .click()

      await expect(page).toHaveURL(new RegExp(`${LIST_URL}/${doc.id}`))
      await expect(page.getByLabel('Title')).toHaveValue(`${tag} ${tag}-open`)
      await expect(page.getByLabel('Slug')).toHaveValue(`${tag}-open`)
      await expect(page.getByLabel('Summary')).toHaveValue('A short summary.')
      await expect(page.getByLabel('Sort order')).toHaveValue('7')
      await expect(page.locator('#field-isFeatured')).toBeChecked()
    })
  })

  test.describe('CMS-F05-S07-AC02: save stores the changes', () => {
    test('should store the changes when the administrator saves an existing service', async ({
      page,
    }) => {
      const slug = `${tag}-edit`
      const doc = await createService(slug)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.getByLabel('Title').fill(`${tag} Changed`)
      await page.getByLabel('Sort order').fill('9')

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(toast(page, 'success')).toBeVisible()
      await expect.poll(async () => (await findBySlug(slug)).title).toBe(`${tag} Changed`)
      expect((await findBySlug(slug)).sortOrder).toBe(9)
    })

    test('should reject a sort order that is not a whole number', async ({ page }) => {
      const slug = `${tag}-decimal`
      const doc = await createService(slug)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.getByLabel('Sort order').fill('1.5')

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page.getByText('Enter a whole number.')).toBeVisible()
      expect((await findBySlug(slug)).sortOrder).toBe(0)
    })
  })

  test.describe('CMS-F05-S07-AC03 and AC04: Cancel and save lead back to the list', () => {
    test('should open the Service List when the administrator clicks Cancel', async ({ page }) => {
      const doc = await createService(`${tag}-cancel-edit`)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await page.getByRole('link', { name: 'Cancel' }).click()

      await expect(page).toHaveURL(new RegExp(`${LIST_URL}(\\?|$)`))
      await expect(page.getByRole('heading', { name: 'Services', level: 1 })).toBeVisible()
    })

    test('should open the Service List from a new service when the administrator clicks Cancel', async ({
      page,
    }) => {
      await page.goto(CREATE_URL)

      await page.getByRole('link', { name: 'Cancel' }).click()

      await expect(page).toHaveURL(new RegExp(`${LIST_URL}(\\?|$)`))
    })

    test('should let the administrator reach the Service List after a save', async ({ page }) => {
      const doc = await createService(`${tag}-after-save`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.getByLabel('Title').fill(`${tag} After save`)
      await page.getByRole('button', { name: 'Save' }).click()
      await expect(toast(page, 'success')).toBeVisible()

      await page.getByRole('link', { name: 'Services' }).first().click()

      await expect(page).toHaveURL(new RegExp(`${LIST_URL}(\\?|$)`))
    })
  })

  test.describe('CMS-F05-S08: delete', () => {
    test('should delete the service only after the administrator confirms (AC01)', async ({
      page,
    }) => {
      const slug = `${tag}-confirm`
      const doc = await createService(slug)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await openDeleteDialog(page)
      await expect(page.locator('#confirm-action')).toBeVisible()
      expect(await findBySlug(slug)).toBeDefined()
      await page.locator('#confirm-action').click()

      await expect.poll(() => findBySlug(slug)).toBeUndefined()
    })

    test('should keep the service when the administrator cancels (AC02)', async ({ page }) => {
      const slug = `${tag}-keep`
      const doc = await createService(slug)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await openDeleteDialog(page)
      await page.locator('#confirm-cancel').click()

      await expect(page.locator('#confirm-action')).toBeHidden()
      expect(await findBySlug(slug)).toBeDefined()
      await expect(page).toHaveURL(new RegExp(`${LIST_URL}/${doc.id}`))
    })

    test('should delete only the selected services from the list (AC01)', async ({ page }) => {
      const goneSlug = `${tag}-bulk-gone`
      const keptSlug = `${tag}-bulk-kept`
      await Promise.all([createService(goneSlug), createService(keptSlug)])
      await page.goto(`${LIST_URL}?limit=100&search=${tag}-bulk`)

      await page.locator('table tbody tr', { hasText: goneSlug }).getByRole('checkbox').check()
      await page.locator('.list-selection').getByRole('button', { name: 'Delete' }).click()
      await page.locator('#confirm-action').click()

      await expect.poll(() => findBySlug(goneSlug)).toBeUndefined()
      expect(await findBySlug(keptSlug)).toBeDefined()
    })

    test('should delete for good, with no trash or restore (AC04)', async ({ page }) => {
      const doc = await createService(`${tag}-forever`)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await openDeleteDialog(page)
      await expect(page.locator('#delete-forever')).toHaveCount(0)
      await page.locator('#confirm-action').click()

      await expect.poll(() => findBySlug(`${tag}-forever`)).toBeUndefined()
    })
  })

  test.describe('CMS-F05-S11-AC02: loading state', () => {
    test('should show a loading message and block a second save while a service is saving', async ({
      page,
    }) => {
      const doc = await createService(`${tag}-loading`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      const release = await holdSaves(page)
      await page.getByLabel('Title').fill(`${tag} Slow save`)

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(page.getByText('Submitting...')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled()
      release()
      await expect(toast(page, 'success')).toBeVisible()
    })
  })

  test.describe('CMS-F05-S11-AC03: saved confirmation', () => {
    test('should confirm a new service when the administrator saves it', async ({ page }) => {
      await page.goto(CREATE_URL)
      await fillForm(page, `${tag}-confirmed`)

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(toast(page, 'success')).toContainText(/successfully created/i)
    })

    test('should confirm a change when the administrator saves an existing service', async ({
      page,
    }) => {
      const doc = await createService(`${tag}-confirm-change`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.getByLabel('Title').fill(`${tag} Confirmed`)

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(toast(page, 'success')).toContainText(/success/i)
    })
  })

  test.describe('CMS-F05-S11-AC04: error message', () => {
    test('should show an error and keep the old title when the server fails', async ({ page }) => {
      const slug = `${tag}-error-500`
      const doc = await createService(slug)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.route(SERVICES_API, (route) =>
        route.request().method() === 'GET'
          ? route.continue()
          : route.fulfill({
              status: 500,
              contentType: 'application/json',
              body: JSON.stringify({ errors: [{ message: 'Something went wrong.' }] }),
            }),
      )
      await page.getByLabel('Title').fill(`${tag} Never saved`)

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(toast(page, 'error')).toBeVisible()
      expect((await findBySlug(slug)).title).toBe(`${tag} ${slug}`)
    })

    test('should show an error when the connection is lost while saving', async ({ page }) => {
      const doc = await createService(`${tag}-offline`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.route(SERVICES_API, (route) =>
        route.request().method() === 'GET' ? route.continue() : route.abort('failed'),
      )
      await page.getByLabel('Title').fill(`${tag} Offline`)

      await page.getByRole('button', { name: 'Save' }).click()

      await expect(toast(page, 'error')).toBeVisible()
    })
  })
})
