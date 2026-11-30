import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createPost } from './helpers/posts'

// PUB-F09-S01 (title and description), S02 (Open Graph), S03 (canonical) and S10 (defaults) on the
// public site. The 60 and 160 character limits (S01-AC04) are covered in page-validation. Every
// record of this run starts with the tag, and the spec deletes them and restores Site Settings.
const tag = `e2e${randomBytes(3).toString('hex')}`
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const PUBLISHED_AT = '2026-10-21T00:00:00.000Z'

let shareImageId: number
let pageImageId: number
let saved: Awaited<ReturnType<typeof stored>>

const meta = (page: Page, selector: string) =>
  page.locator(selector).first().getAttribute('content')

async function stored() {
  const payload = await getPayload({ config })
  return payload.findGlobal({ slug: 'siteSettings', depth: 0 })
}

async function setSettings(data: Record<string, unknown>) {
  const payload = await getPayload({ config })
  await payload.updateGlobal({ slug: 'siteSettings', data: { siteName: `${tag} Acme`, ...data } })
}

async function createImage(name: string) {
  const payload = await getPayload({ config })
  const media = await payload.create({
    collection: 'media',
    data: { alt: `${tag} ${name}` },
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-${name}.png`, size: PNG.length },
  })
  return Number(media.id)
}

async function createPage(slug: string, seo: Record<string, unknown> = {}) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: { title: `${tag} ${slug}`, slug, _status: 'published', seo: seo as never },
  })
}

test.beforeAll(async () => {
  saved = await stored()
  shareImageId = await createImage('share')
  pageImageId = await createImage('page')
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { like: tag } } })
  await payload.delete({ collection: 'posts', where: { slug: { like: tag } } })
  await payload.updateGlobal({
    slug: 'siteSettings',
    data: {
      siteName: saved.siteName,
      socialLinks: (saved.socialLinks ?? []).map(({ platform, url }) => ({ platform, url })),
      defaultSeoTitle: saved.defaultSeoTitle ?? null,
      defaultSeoDescription: saved.defaultSeoDescription ?? null,
      defaultSocialImage:
        typeof saved.defaultSocialImage === 'object'
          ? (saved.defaultSocialImage?.id ?? null)
          : (saved.defaultSocialImage ?? null),
    },
  })
  await payload.delete({ collection: 'media', where: { filename: { like: tag } } })
})

test.describe('page metadata', () => {
  test('should use the SEO title, description and social image of the page (S01 AC01, AC02, S02 AC01, AC02)', async ({
    page,
  }) => {
    await setSettings({ defaultSeoTitle: null, defaultSeoDescription: null })
    const slug = `${tag}-own`
    await createPage(slug, {
      title: `${tag} own title`,
      description: `${tag} own description`,
      image: pageImageId,
    })

    await page.goto(`/${slug}`)

    await expect(page).toHaveTitle(`${tag} own title`)
    expect(await meta(page, 'meta[name="description"]')).toBe(`${tag} own description`)
    expect(await meta(page, 'meta[property="og:title"]')).toBe(`${tag} own title`)
    expect(await meta(page, 'meta[property="og:description"]')).toBe(`${tag} own description`)
    expect(await meta(page, 'meta[property="og:image"]')).toContain(`${tag}-page`)
  })

  test('should use the site name and set no description when no SEO value exists anywhere (S01 AC03, S02 AC04, S10 AC03)', async ({
    page,
  }) => {
    await setSettings({
      defaultSeoTitle: null,
      defaultSeoDescription: null,
      defaultSocialImage: null,
    })
    const slug = `${tag}-bare`
    await createPage(slug)

    await page.goto(`/${slug}`)

    await expect(page).toHaveTitle(`${tag} Acme`)
    await expect(page.locator('meta[name="description"]')).toHaveCount(0)
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(0)
  })

  test('should use the Site Settings defaults and the new default after it changes (S02 AC03, S10 AC01, AC02)', async ({
    page,
  }) => {
    await setSettings({
      defaultSeoTitle: `${tag} default title`,
      defaultSeoDescription: `${tag} default description`,
      defaultSocialImage: shareImageId,
    })
    const slug = `${tag}-defaults`
    await createPage(slug)

    await page.goto(`/${slug}`)

    await expect(page).toHaveTitle(`${tag} default title`)
    expect(await meta(page, 'meta[name="description"]')).toBe(`${tag} default description`)
    expect(await meta(page, 'meta[property="og:image"]')).toContain(`${tag}-share`)

    await setSettings({ defaultSeoTitle: `${tag} newer title` })
    await page.goto(`/${slug}`)

    await expect(page).toHaveTitle(`${tag} newer title`)
  })
})

test.describe('canonical URL and Open Graph URL', () => {
  test('should use the canonical URL typed by the administrator for a page and a post (S03 AC02)', async ({
    page,
  }) => {
    const pageSlug = `${tag}-canon`
    const postSlug = `${tag}-canon-post`
    await createPage(pageSlug, { canonicalUrl: 'https://example.com/original-page' })
    await createPost(tag, postSlug, 'published', {
      publishedAt: PUBLISHED_AT,
      seo: { canonicalUrl: 'https://example.com/original-post' },
    })

    await page.goto(`/${pageSlug}`)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://example.com/original-page',
    )
    expect(await meta(page, 'meta[property="og:url"]')).toBe('https://example.com/original-page')

    await page.goto(`/blog/${postSlug}`)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://example.com/original-post',
    )
  })

  test('should default the canonical URL to the public URL of the page and the post (S03 AC01, AC03, S02 AC01)', async ({
    page,
  }) => {
    test.skip(!process.env.SERVER_URL, 'The site address SERVER_URL is not set.')
    const origin = process.env.SERVER_URL
    const pageSlug = `${tag}-plain`
    const postSlug = `${tag}-plain-post`
    await createPage(pageSlug)
    await createPost(tag, postSlug, 'published', { publishedAt: PUBLISHED_AT })

    await page.goto(`/${pageSlug}`)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${origin}/${pageSlug}`,
    )
    expect(await meta(page, 'meta[property="og:url"]')).toBe(`${origin}/${pageSlug}`)

    await page.goto(`/blog/${postSlug}`)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${origin}/blog/${postSlug}`,
    )
  })
})
