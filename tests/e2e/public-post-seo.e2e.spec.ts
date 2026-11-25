import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createPost } from './helpers/posts'

// PUB-F05-S07 (Render post metadata) and S10 (Show post states: Success). The unknown slug of
// S10 AC02 is covered in public-post-url. Loading and error depend on timing, so they are covered
// in the unit specs. Every post of this run starts with the tag, and the spec deletes them.
const tag = `e2e${randomBytes(3).toString('hex')}`
const PUBLISHED_AT = '2026-10-21T00:00:00.000Z'
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

let mediaId: number

const meta = (page: Page, selector: string) =>
  page.locator(selector).first().getAttribute('content')

test.beforeAll(async () => {
  const payload = await getPayload({ config })
  const media = await payload.create({
    collection: 'media',
    data: { alt: `${tag} share image` },
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-share.png`, size: PNG.length },
  })
  mediaId = Number(media.id)
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'posts', where: { slug: { like: tag } } })
  await payload.delete({ collection: 'media', where: { filename: { like: tag } } })
})

test.describe('visitor', () => {
  test('should render the SEO title, description and Open Graph data of the post (S07 AC01, AC02)', async ({
    page,
  }) => {
    const slug = `${tag}-with-seo`
    await createPost(tag, slug, 'published', {
      publishedAt: PUBLISHED_AT,
      seo: { title: `${tag} SEO title`, description: `${tag} SEO description`, image: mediaId },
    })

    await page.goto(`/blog/${slug}`)

    await expect(page).toHaveTitle(`${tag} SEO title`)
    expect(await meta(page, 'meta[name="description"]')).toBe(`${tag} SEO description`)
    expect(await meta(page, 'meta[property="og:title"]')).toBe(`${tag} SEO title`)
    expect(await meta(page, 'meta[property="og:description"]')).toBe(`${tag} SEO description`)
    expect(await meta(page, 'meta[property="og:image"]')).toContain(`${tag}-share`)
  })

  test('should use the title and the excerpt of the post when no SEO value is set (S07 AC03)', async ({
    page,
  }) => {
    const slug = `${tag}-no-seo`
    await createPost(tag, slug, 'published', {
      title: `${tag} Plain post`,
      publishedAt: PUBLISHED_AT,
    })

    await page.goto(`/blog/${slug}`)

    await expect(page).toHaveTitle(`${tag} Plain post`)
    expect(await meta(page, 'meta[name="description"]')).toBe(`${tag} excerpt of ${slug}`)
    expect(await meta(page, 'meta[property="og:title"]')).toBe(`${tag} Plain post`)
  })

  test('should show the post in the Success state once it has loaded (S10 AC04)', async ({
    page,
  }) => {
    const slug = `${tag}-success`
    await createPost(tag, slug, 'published', {
      title: `${tag} Success post`,
      publishedAt: PUBLISHED_AT,
    })

    const response = await page.goto(`/blog/${slug}`)

    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: `${tag} Success post` })).toBeVisible()
    await expect(page.getByText(`${tag} body`)).toBeVisible()
    await expect(page.getByRole('status')).toHaveCount(0)
  })
})
