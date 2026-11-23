import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real services. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

type Seed = { title: string; slug: string; sortOrder: number; isFeatured: boolean }
// Title order (Alpha, Beta, Gamma, Zeta) differs from sort order, so the list order is proven.
const zeta: Seed = { title: `${tag} Zeta`, slug: `${tag}-zeta`, sortOrder: 0, isFeatured: false }
const alpha: Seed = { title: `${tag} Alpha`, slug: `${tag}-alpha`, sortOrder: 1, isFeatured: true }
const beta: Seed = { title: `${tag} Beta`, slug: `${tag}-beta`, sortOrder: 1, isFeatured: false }
const gamma: Seed = { title: `${tag} Gamma`, slug: `${tag}-gamma`, sortOrder: 2, isFeatured: true }
const seeds = [gamma, beta, zeta, alpha]
const expectedOrder = [zeta, alpha, beta, gamma].map((seed) => seed.title)

const LIST_URL = '/admin/collections/services'
const listUrl = (query = '') => `${LIST_URL}?limit=100&${query}`

test.beforeAll(async () => {
  admin = await createTestAdmin()
  const payload = await getPayload({ config })
  for (const seed of seeds) {
    await payload.create({ collection: 'services', data: { ...seed, summary: 'A short summary.' } })
  }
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

const rowFor = (page: Page, seed: Seed) => page.locator('table tbody tr', { hasText: seed.title })

// Titles of this run's rows, in the order the list shows them.
async function visibleTitles(page: Page) {
  const pattern = new RegExp(`${tag} (Alpha|Beta|Gamma|Zeta)`)
  const texts = await page.locator('table tbody tr').allInnerTexts()
  return texts.flatMap((text) => text.match(pattern)?.[0] ?? [])
}

test.describe('signed-out access (CMS-F05-S01-AC03)', () => {
  test('should send a signed-out visitor to the Sign In screen', async ({ page }) => {
    await page.goto(LIST_URL)
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('should deny the services API without a session', async ({ request }) => {
    const response = await request.get('/api/services')
    expect([401, 403]).toContain(response.status())
  })
})

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F05-S01-AC01: list shows title, featured flag and sort order', () => {
    test('should show the three columns for each service', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}`))

      const headers = page.locator('table thead th')
      await expect(headers.filter({ hasText: 'Title' })).toBeVisible()
      await expect(headers.filter({ hasText: 'Featured' })).toBeVisible()
      await expect(headers.filter({ hasText: 'Sort order' })).toBeVisible()
    })

    test('should show the featured flag and sort order of each service', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}`))

      await expect(rowFor(page, alpha)).toContainText('true')
      await expect(rowFor(page, alpha)).toContainText('1')
      await expect(rowFor(page, beta)).toContainText('false')
      await expect(rowFor(page, gamma)).toContainText('2')
    })
  })

  test.describe('CMS-F05-S01-AC02: list is in sort order', () => {
    test('should list services by sort order, with equal numbers ordered by title', async ({
      page,
    }) => {
      await page.goto(listUrl(`search=${tag}`))

      await expect(rowFor(page, alpha)).toBeVisible()
      expect(await visibleTitles(page)).toEqual(expectedOrder)
    })
  })

  test.describe('CMS-F05-S01-AC03: list loads for a signed-in administrator', () => {
    test('should load the list when the administrator opens Services', async ({ page }) => {
      const response = await page.goto(listUrl())

      expect(response?.ok()).toBe(true)
      await expect(page.getByRole('heading', { name: 'Services', level: 1 })).toBeVisible()
    })
  })

  test.describe('CMS-F05-S11-AC01: empty state', () => {
    test('should show the empty state with a Create button when no service is listed', async ({
      page,
    }) => {
      await page.goto(`${LIST_URL}?search=${tag}-nothing-matches`)

      await expect(page.getByText('No Services found')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Create new Service' }).first()).toBeVisible()
    })

    test('should not show the empty state when a service is listed', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}`))

      await expect(rowFor(page, alpha)).toBeVisible()
      await expect(page.getByText('No Services found')).toHaveCount(0)
    })
  })
})
