import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real pages.
const tag = `e2e${randomBytes(3).toString('hex')}`
const createdIds: Array<number | string> = []

type Seed = { title: string; slug: string; status: 'draft' | 'published' }
// Created in this order, so updated time ascends alpha, beta, gamma.
const alpha: Seed = { title: `${tag} Alpha`, slug: `${tag}-alpha`, status: 'published' }
const beta: Seed = { title: `${tag} Beta`, slug: `${tag}-beta`, status: 'draft' }
const gamma: Seed = {
  title: `${tag} Gamma`,
  slug: `${tag}-gamma-` + 'x'.repeat(80),
  status: 'draft',
}
const seeds = [alpha, beta, gamma]
const titles = seeds.map((seed) => seed.title)

test.beforeAll(async () => {
  admin = await createTestAdmin()
  const payload = await getPayload({ config })
  for (const [index, seed] of seeds.entries()) {
    // Distinct update times so the sort by time has a known order.
    if (index > 0) await new Promise((resolve) => setTimeout(resolve, 20))
    const doc = await payload.create({
      collection: 'pages',
      data: { title: seed.title, slug: seed.slug, _status: seed.status },
    })
    createdIds.push(doc.id)
  }
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await Promise.all([
    ...createdIds.map((id) => payload.delete({ collection: 'pages', id })),
    admin?.remove(),
  ])
})

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

const listUrl = (query = '') => `/admin/collections/pages?limit=100&${query}`

const rowFor = (page: Page, seed: Seed) => page.locator('table tbody tr', { hasText: seed.title })

// Titles of this run's rows, in the order the list shows them.
async function visibleTitles(page: Page) {
  const pattern = new RegExp(`${tag} (${['Alpha', 'Beta', 'Gamma'].join('|')})`)
  const texts = await page.locator('table tbody tr').allInnerTexts()
  return texts.flatMap((text) => text.match(pattern)?.[0] ?? [])
}

test.describe('signed-out access (CMS-F02-S01-AC02)', () => {
  test('should send a signed-out visitor to the Sign In screen', async ({ page }) => {
    await page.goto(listUrl())
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('should deny the pages API without a session', async ({ request }) => {
    const response = await request.get('/api/pages')
    expect([401, 403]).toContain(response.status())
  })
})

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F02-S01-AC01: list shows title, slug, state and updated time', () => {
    test('should show the four columns for each page', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}`))

      const headers = page.locator('table thead th')
      await expect(headers.filter({ hasText: 'Title' })).toBeVisible()
      await expect(headers.filter({ hasText: 'Slug' })).toBeVisible()
      await expect(headers.filter({ hasText: /Status/i })).toBeVisible()
      await expect(headers.filter({ hasText: 'Updated At' })).toBeVisible()

      await expect(rowFor(page, alpha)).toContainText(alpha.slug)
      await expect(rowFor(page, alpha)).toContainText('Published')
      await expect(rowFor(page, beta)).toContainText('Draft')
    })

    test('should keep a very long slug inside the page', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}`))
      await expect(rowFor(page, gamma)).toBeVisible()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      )
      expect(overflow).toBe(false)
    })
  })

  test.describe('CMS-F02-S01-AC02: list loads for a signed-in administrator', () => {
    test('should load the list when the administrator opens Pages', async ({ page }) => {
      const response = await page.goto(listUrl())
      expect(response?.ok()).toBe(true)
      await expect(page.getByRole('heading', { name: 'Pages', level: 1 })).toBeVisible()
    })
  })

  test.describe('CMS-F02-S01-AC03: search by title', () => {
    test('should show only pages whose title matches', async ({ page }) => {
      await page.goto(listUrl(`search=${encodeURIComponent(beta.title)}`))
      await expect(rowFor(page, beta)).toBeVisible()
      expect(await visibleTitles(page)).toEqual([beta.title])
    })

    test('should ignore letter case', async ({ page }) => {
      await page.goto(listUrl(`search=${encodeURIComponent(beta.title.toUpperCase())}`))
      await expect(rowFor(page, beta)).toBeVisible()
    })

    test('should show the empty state when nothing matches', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}-no-such-title`))
      await expect(page.locator('table tbody tr')).toHaveCount(0)
      await expect(page.getByText(/no pages found/i)).toBeVisible()
    })
  })

  test.describe('CMS-F02-S01-AC04: sort by title and updated time', () => {
    // Seed order is also title order, so both keys give the same expected order.
    for (const key of ['title', 'updatedAt']) {
      test(`should sort by ${key} ascending and descending`, async ({ page }) => {
        await page.goto(listUrl(`search=${tag}&sort=${key}`))
        await expect(rowFor(page, alpha)).toBeVisible()
        expect(await visibleTitles(page)).toEqual(titles)

        await page.goto(listUrl(`search=${tag}&sort=-${key}`))
        await expect(rowFor(page, alpha)).toBeVisible()
        expect(await visibleTitles(page)).toEqual([...titles].reverse())
      })
    }

    test('should offer sorting on the Title and Updated At headers', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}`))
      const headers = page.locator('table thead th')
      await expect(headers.filter({ hasText: 'Title' }).locator('button')).not.toHaveCount(0)
      await expect(headers.filter({ hasText: 'Updated At' }).locator('button')).not.toHaveCount(0)
    })
  })

  test.describe('CMS-F02-S01-AC05: filter by publication state', () => {
    const filter = (status: string) => `search=${tag}&where[and][0][_status][equals]=${status}`

    test('should show only published pages', async ({ page }) => {
      await page.goto(listUrl(filter('published')))
      await expect(rowFor(page, alpha)).toBeVisible()
      expect(await visibleTitles(page)).toEqual([alpha.title])
    })

    test('should show only draft pages', async ({ page }) => {
      await page.goto(listUrl(filter('draft')))
      await expect(rowFor(page, beta)).toBeVisible()
      expect((await visibleTitles(page)).sort()).toEqual([beta.title, gamma.title])
    })

    test('should show all pages again when the filter is removed', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}`))
      await expect(rowFor(page, alpha)).toBeVisible()
      expect(await visibleTitles(page)).toHaveLength(3)
    })
  })
})
