import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real categories. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/categories'
const listUrl = (query = '') => `${LIST_URL}?limit=100&${query}`

const news = { name: `${tag} News`, slug: `${tag}-news` }
const events = { name: `${tag} Events`, slug: `${tag}-events` }

test.beforeAll(async () => {
  admin = await createTestAdmin()
  const payload = await getPayload({ config })
  for (const data of [news, events]) await payload.create({ collection: 'categories', data })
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

test.describe('signed-out access', () => {
  test('should send a signed-out visitor to the Sign In screen', async ({ page }) => {
    await page.goto(LIST_URL)
    await expect(page).toHaveURL(/\/admin\/login/)
  })
})

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F11-S01-AC01: list shows name and slug', () => {
    test('should show the name and slug of each category', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}`))

      const headers = page.locator('table thead th')
      await expect(headers.filter({ hasText: 'Name' })).toBeVisible()
      await expect(headers.filter({ hasText: 'Slug' })).toBeVisible()
      for (const item of [news, events]) {
        const row = page.locator('table tbody tr', { hasText: item.name })
        await expect(row).toContainText(item.slug)
      }
    })
  })

  test.describe('CMS-F11-S01-AC02: list loads for a signed-in administrator', () => {
    test('should load the list when the administrator opens Categories', async ({ page }) => {
      const response = await page.goto(listUrl())

      expect(response?.ok()).toBe(true)
      await expect(page.getByRole('heading', { name: 'Categories', level: 1 })).toBeVisible()
    })
  })

  test.describe('CMS-F11-S01-AC03: categories only, no tags', () => {
    test('should not offer a Tags collection', async ({ page }) => {
      await page.goto(listUrl())
      await expect(page.getByRole('link', { name: /^Tags$/ })).toHaveCount(0)

      const response = await page.request.get('/api/tags')
      expect(response.status()).toBe(404)
    })
  })

  test.describe('CMS-F11-S06-AC01: empty state', () => {
    test('should show the empty state with a Create button when no category is listed', async ({
      page,
    }) => {
      await page.goto(`${LIST_URL}?search=${tag}-nothing-matches`)

      await expect(page.getByText('No Categories found')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Create new Category' }).first()).toBeVisible()
    })
  })
})
