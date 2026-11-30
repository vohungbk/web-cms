import { randomBytes } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'

// PUB-F11-S01 (Not found), S02 (link home) and S07-AC01 (status code). The error page (S03, S04,
// S07-AC02) and the fallback message (S10) need a server that fails, so they are covered in
// tests/unit/status-pages.spec.tsx. Every record of this run starts with the tag.
const tag = `e2e${randomBytes(3).toString('hex')}`

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { like: tag } } })
})

const unknown = [
  { label: 'a page address', path: `/${tag}-missing` },
  { label: 'an address with several segments', path: `/${tag}/missing/deeper` },
  { label: 'a post address', path: `/blog/${tag}-missing` },
]

test.describe('not found page', () => {
  for (const { label, path } of unknown) {
    test(`should show the not found page with status 404 for ${label} (S01 AC01, S07 AC01)`, async ({
      page,
    }) => {
      const response = await page.goto(path)

      expect(response?.status()).toBe(404)
      await expect(
        page.getByRole('heading', { level: 1, name: 'A little off the beaten path.' }),
      ).toBeVisible()
    })
  }

  test('should show the not found page for a page that is not published (S01 AC01)', async ({
    page,
  }) => {
    const payload = await getPayload({ config })
    await payload.create({
      collection: 'pages',
      data: { title: `${tag} draft`, slug: `${tag}-draft`, _status: 'draft' },
    })

    const response = await page.goto(`/${tag}-draft`)

    expect(response?.status()).toBe(404)
    await expect(
      page.getByRole('heading', { level: 1, name: 'A little off the beaten path.' }),
    ).toBeVisible()
  })

  test('should keep the header, the footer and the navigation (S01 AC02)', async ({ page }) => {
    await page.goto(`/${tag}/missing/deeper`)

    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeVisible()
  })

  test('should show the placeholder copy (S01 AC03)', async ({ page }) => {
    await page.goto(`/${tag}-missing`)

    await expect(page.getByText(/We can’t find the page you’re looking for/)).toBeVisible()
  })

  test('should open Home from the link on the page (S02 AC01, AC02)', async ({ page }) => {
    await page.goto(`/${tag}-missing`)

    await page.getByRole('main').getByRole('link', { name: 'Go home' }).click()

    await expect(page).toHaveURL(/\/$/)
    expect(await page.title()).not.toBe('')
  })
})
