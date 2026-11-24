import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createPost } from './helpers/posts'

// PUB-F04-S03 (Browse more posts: numbered pagination, 9 posts per page). Real posts may exist, so
// the 20 posts of this run are dated in 2098: they sort first, newest first, and fill page 1 (posts
// 20 to 12) and page 2 (posts 11 to 3) completely whatever else is in the database. A failing page
// load (AC03) cannot be made from the browser, so the retry is covered in
// tests/unit/blog-pagination.spec.tsx. The empty Blog (S04) depends on every post in the database
// and is covered in tests/unit/blog-page.spec.tsx.
const tag = `e2e${randomBytes(3).toString('hex')}`
const DESKTOP = { width: 1280, height: 800 }
const MOBILE = { width: 375, height: 812 }
const day = (n: number) => String(n).padStart(2, '0')

test.beforeAll(async () => {
  for (let n = 1; n <= 20; n++) {
    await createPost(tag, `${tag}-${day(n)}`, 'published', {
      title: `${tag} Post ${day(n)}`,
      publishedAt: `2098-01-${day(n)}T00:00:00.000Z`,
    })
  }
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'posts', where: { slug: { like: tag } } })
})

const cards = (page: Page) => page.getByTestId('blog-post-item')
// The posts stream in behind the loading state, so wait until the first card is shown.
const ownTitles = async (page: Page) => {
  await expect(cards(page).first()).toBeVisible()
  const titles = await cards(page).getByRole('heading', { level: 2 }).allTextContents()
  return titles.filter((title) => title.startsWith(tag))
}
const titlesFrom = (from: number, to: number) =>
  Array.from({ length: from - to + 1 }, (_, index) => `${tag} Post ${day(from - index)}`)
const totalPages = async (page: Page) => {
  const caption = await page.getByText(/^Page \d+ of \d+$/).textContent()
  return Number(caption?.match(/of (\d+)/)?.[1])
}

test.describe('visitor', () => {
  test.use({ viewport: DESKTOP })

  test('should show 9 posts on the first page, newest first (AC04)', async ({ page }) => {
    await page.goto('/blog')

    await expect(cards(page)).toHaveCount(9)
    expect(await ownTitles(page)).toEqual(titlesFrom(20, 12))
  })

  test('should show the next posts when the visitor uses Next (AC01)', async ({ page }) => {
    await page.goto('/blog')

    await page.getByRole('link', { name: 'Next' }).click()

    await expect(page).toHaveURL(/\/blog\?page=2$/)
    await expect(cards(page)).toHaveCount(9)
    expect(await ownTitles(page)).toEqual(titlesFrom(11, 3))
  })

  test('should open a page from its number and go back with Previous (AC01)', async ({ page }) => {
    await page.goto('/blog')

    await page.getByRole('link', { name: 'Page 2' }).click()
    await expect(page.getByText(/^Page 2 of \d+$/)).toBeVisible()
    await page.getByRole('link', { name: 'Previous' }).click()

    await expect(page).toHaveURL(/\/blog$/)
    await expect(page.getByText(/^Page 1 of \d+$/)).toBeVisible()
  })

  test('should show the current page and the number of pages (AC01)', async ({ page }) => {
    await page.goto('/blog?page=2')

    await expect(page.getByRole('navigation', { name: 'Pagination' })).toBeVisible()
    await expect(
      page.getByRole('navigation', { name: 'Pagination' }).locator('[aria-current="page"]'),
    ).toHaveText(/2/)
    expect(await totalPages(page)).toBeGreaterThanOrEqual(3)
  })

  test('should offer no Previous link on the first page and no Next link on the last (AC05)', async ({
    page,
  }) => {
    await page.goto('/blog')
    await expect(page.getByRole('link', { name: 'Previous' })).toHaveCount(0)
    const last = await totalPages(page)

    await page.goto(`/blog?page=${last}`)

    await expect(page.getByText(`Page ${last} of ${last}`)).toBeVisible()
    await expect(page.getByRole('link', { name: 'Next' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Previous' })).toBeVisible()
  })

  test('should answer not found for a page beyond the last page (AC02)', async ({ page }) => {
    await page.goto('/blog')
    const last = await totalPages(page)

    const response = await page.goto(`/blog?page=${last + 1}`)

    expect(response?.status()).toBe(404)
  })

  for (const value of ['0', '-1', 'abc', '1.5']) {
    test(`should answer not found when the page is "${value}" (AC02)`, async ({ request }) => {
      expect((await request.get(`/blog?page=${value}`)).status()).toBe(404)
    })
  }

  test('should keep Previous, the numbers and Next in one row on desktop', async ({ page }) => {
    await page.goto('/blog?page=2')

    const previous = await page.getByRole('link', { name: 'Previous' }).boundingBox()
    const next = await page.getByRole('link', { name: 'Next' }).boundingBox()

    expect(previous?.y).toBe(next?.y)
  })
})

test.describe('visitor on mobile', () => {
  test.use({ viewport: MOBILE })

  test('should stack Previous above the numbers and Next below them', async ({ page }) => {
    await page.goto('/blog?page=2')

    const previous = await page.getByRole('link', { name: 'Previous' }).boundingBox()
    const numbers = await page.getByRole('link', { name: 'Page 1' }).boundingBox()
    const next = await page.getByRole('link', { name: 'Next' }).boundingBox()

    expect(previous!.y).toBeLessThan(numbers!.y)
    expect(numbers!.y).toBeLessThan(next!.y)
  })
})
