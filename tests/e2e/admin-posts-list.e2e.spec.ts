import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real posts. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

type Seed = { title: string; slug: string; status: 'draft' | 'published'; publishedAt?: string }
// Title order (Alpha, Beta, Gamma) differs from published date order, so each sort is proven.
const alpha: Seed = {
  title: `${tag} Alpha`,
  slug: `${tag}-alpha`,
  status: 'published',
  publishedAt: '2026-03-01T00:00:00.000Z',
}
const beta: Seed = { title: `${tag} Beta`, slug: `${tag}-beta`, status: 'draft' }
const gamma: Seed = {
  title: `${tag} Gamma`,
  slug: `${tag}-gamma`,
  status: 'published',
  publishedAt: '2026-01-01T00:00:00.000Z',
}
const seeds = [gamma, beta, alpha]

const LIST_URL = '/admin/collections/posts'
const listUrl = (query = '') => `${LIST_URL}?limit=100&${query}`

test.beforeAll(async () => {
  admin = await createTestAdmin()
  const payload = await getPayload({ config })
  for (const { status, ...seed } of seeds) {
    await payload.create({
      collection: 'posts',
      data: { ...seed, excerpt: 'A short excerpt.', _status: status },
    })
  }
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await Promise.all([
    payload.delete({ collection: 'posts', where: { slug: { like: tag } } }),
    admin?.remove(),
  ])
})

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

// Titles of this run's rows, in the order the list shows them.
async function visibleTitles(page: Page) {
  const pattern = new RegExp(`${tag} (Alpha|Beta|Gamma)`)
  const texts = await page.locator('table tbody tr').allInnerTexts()
  return texts.flatMap((text) => text.match(pattern)?.[0] ?? [])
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

  test.describe('CMS-F04-S01-AC01: list shows title, slug, state and date', () => {
    test('should show the four columns', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}`))

      const headers = page.locator('table thead th')
      await expect(headers.filter({ hasText: 'Title' })).toBeVisible()
      await expect(headers.filter({ hasText: 'Slug' })).toBeVisible()
      await expect(headers.filter({ hasText: /Status/i })).toBeVisible()
      await expect(headers.filter({ hasText: 'Published date' })).toBeVisible()
    })

    test('should show the slug and state of each post', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}`))

      const row = (seed: Seed) => page.locator('table tbody tr', { hasText: seed.title })
      await expect(row(alpha)).toContainText(alpha.slug)
      await expect(row(alpha)).toContainText(/published/i)
      await expect(row(beta)).toContainText(/draft/i)
    })
  })

  test.describe('CMS-F04-S01-AC02: list loads for a signed-in administrator', () => {
    test('should load the list when the administrator opens Posts', async ({ page }) => {
      const response = await page.goto(listUrl())

      expect(response?.ok()).toBe(true)
      await expect(page.getByRole('heading', { name: 'Posts', level: 1 })).toBeVisible()
    })
  })

  test.describe('CMS-F04-S01-AC03: search by title', () => {
    test('should find only the posts whose title matches', async ({ page }) => {
      await page.goto(listUrl(`search=${encodeURIComponent(`${tag} Beta`)}`))

      await expect.poll(() => visibleTitles(page)).toEqual([beta.title])
    })

    test('should not search the slug', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}-gamma`))

      await expect(page.getByText('No Posts found')).toBeVisible()
    })
  })

  test.describe('CMS-F04-S01-AC04: sort by title and published date', () => {
    test('should sort by title ascending and descending', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}&sort=title`))
      await expect.poll(() => visibleTitles(page)).toEqual([alpha, beta, gamma].map((s) => s.title))

      await page.goto(listUrl(`search=${tag}&sort=-title`))
      await expect.poll(() => visibleTitles(page)).toEqual([gamma, beta, alpha].map((s) => s.title))
    })

    test('should sort by published date, with the draft that has no date last', async ({
      page,
    }) => {
      await page.goto(listUrl(`search=${tag}&sort=publishedAt`))
      await expect
        .poll(async () => (await visibleTitles(page)).slice(0, 2))
        .toEqual([gamma.title, alpha.title])

      await page.goto(listUrl(`search=${tag}&sort=-publishedAt`))
      await expect
        .poll(async () => (await visibleTitles(page)).filter((t) => t !== beta.title))
        .toEqual([alpha.title, gamma.title])
    })

    test('should offer sorting on the Title and Published date headers', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}`))

      const headers = page.locator('table thead th')
      await expect(headers.filter({ hasText: 'Title' }).locator('button')).not.toHaveCount(0)
      await expect(headers.filter({ hasText: 'Published date' }).locator('button')).not.toHaveCount(
        0,
      )
    })
  })

  test.describe('CMS-F04-S01-AC05: filter by publication state', () => {
    const filter = (status: string) => `search=${tag}&where[and][0][_status][equals]=${status}`

    test('should show only published posts when filtered by published', async ({ page }) => {
      await page.goto(listUrl(filter('published')))
      await expect
        .poll(async () => (await visibleTitles(page)).sort())
        .toEqual([alpha.title, gamma.title])
    })

    test('should show only draft posts when filtered by draft', async ({ page }) => {
      await page.goto(listUrl(filter('draft')))
      await expect.poll(() => visibleTitles(page)).toEqual([beta.title])
    })

    test('should show all posts again when the filter is removed', async ({ page }) => {
      await page.goto(listUrl(`search=${tag}`))
      await expect.poll(async () => (await visibleTitles(page)).length).toBe(3)
    })
  })

  test.describe('CMS-F04-S13-AC01: empty state', () => {
    test('should show the empty state with a Create button when no post is listed', async ({
      page,
    }) => {
      await page.goto(`${LIST_URL}?search=${tag}-nothing-matches`)

      await expect(page.getByText('No Posts found')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Create new Post' }).first()).toBeVisible()
    })
  })
})
