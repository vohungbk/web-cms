import { randomBytes } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createPost } from './helpers/posts'

// Unique per run, so the specs never clash with real posts. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'posts', where: { slug: { like: tag } } })
})

async function setStatus(slug: string, status: 'draft' | 'published') {
  const payload = await getPayload({ config })
  await payload.update({
    collection: 'posts',
    where: { slug: { equals: slug } },
    data: { _status: status },
  })
}

test.describe('visitor', () => {
  test('should list a published post in the Blog and leave out a draft (CMS-F04-S08-AC02)', async ({
    page,
  }) => {
    await createPost(tag, `${tag}-live`, 'published', { title: `${tag} Live post` })
    await createPost(tag, `${tag}-hidden`, 'draft', { title: `${tag} Hidden post` })

    await page.goto('/blog')

    await expect(page.getByRole('link', { name: `${tag} Live post` })).toBeVisible()
    await expect(page.getByText(`${tag} Hidden post`)).toHaveCount(0)
  })

  test('should show a published post at its URL (CMS-F04-S08-AC05)', async ({ page }) => {
    const slug = `${tag}-detail`
    await createPost(tag, slug, 'published', {
      title: `${tag} Detail post`,
      publishedAt: '2026-03-01T00:00:00.000Z',
    })

    await page.goto(`/blog/${slug}`)

    await expect(page.getByRole('heading', { level: 1, name: `${tag} Detail post` })).toBeVisible()
    await expect(page.getByText(`${tag} body`)).toBeVisible()
    await expect(page.getByText('1 March 2026')).toBeVisible()
  })

  test('should get not found for a draft post (CMS-F04-S08-AC05)', async ({ request }) => {
    const slug = `${tag}-draft-url`
    await createPost(tag, slug, 'draft')

    expect((await request.get(`/blog/${slug}`)).status()).toBe(404)
  })

  test('should get not found for a post that does not exist (CMS-F04-S08-AC05)', async ({
    request,
  }) => {
    expect((await request.get(`/blog/${tag}-missing`)).status()).toBe(404)
  })

  test('should list a published post in the sitemap and leave out a draft (CMS-F04-S08-AC03)', async ({
    request,
  }) => {
    await createPost(tag, `${tag}-map-live`, 'published')
    await createPost(tag, `${tag}-map-draft`, 'draft')

    const xml = await (await request.get('/sitemap.xml')).text()

    expect(xml).toContain(`/blog/${tag}-map-live`)
    expect(xml).not.toContain(`/blog/${tag}-map-draft`)
  })

  test('should remove an unpublished post from the Blog, its URL and the sitemap (CMS-F04-S09-AC01, AC02, AC03)', async ({
    page,
    request,
  }) => {
    const slug = `${tag}-gone`
    await createPost(tag, slug, 'published', { title: `${tag} Gone post` })
    await setStatus(slug, 'draft')

    await page.goto('/blog')
    await expect(page.getByText(`${tag} Gone post`)).toHaveCount(0)
    expect((await request.get(`/blog/${slug}`)).status()).toBe(404)
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain(`/blog/${slug}`)
  })

  test('should list a post again after it is published again (CMS-F04-S08-AC02)', async ({
    page,
  }) => {
    const slug = `${tag}-back`
    await createPost(tag, slug, 'published', { title: `${tag} Back post` })
    await setStatus(slug, 'draft')
    await setStatus(slug, 'published')

    await page.goto('/blog')

    await expect(page.getByText(`${tag} Back post`)).toBeVisible()
  })

  test('should not expose draft posts through the API (CMS-F04-S08-AC04)', async ({ request }) => {
    const slug = `${tag}-api-draft`
    const doc = await createPost(tag, slug, 'draft')

    const response = await request.get(`/api/posts/${doc.id}?draft=true`)

    expect([401, 403]).toContain(response.status())
    expect(await response.text()).not.toContain(tag)
  })
})
