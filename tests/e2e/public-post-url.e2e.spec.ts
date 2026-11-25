import { randomBytes } from 'node:crypto'
import { expect, test, type APIRequestContext } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { createPost } from './helpers/posts'

// PUB-F05-S04 (Open post by slug), S05 (Block unpublished posts) and S09 (Handle changed slug).
// A published post, a draft post and an unknown slug are already covered in blog-public
// (S04 AC01, AC02, AC04 and S05 AC01, AC04). This spec covers the rest. Every post of this run
// starts with the tag, and the spec deletes them.
const tag = `e2e${randomBytes(3).toString('hex')}`

let admin: TestAdmin

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'posts', where: { slug: { like: tag } } })
  await admin?.remove()
})

// A separate request context, so the visitor in `page` never shares the administrator's cookies.
async function signInApi(request: APIRequestContext) {
  const login = await request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(login).toBeOK()
}

test.describe('visitor', () => {
  test('should open a published post at /blog/{slug} (S04 AC01, AC05)', async ({ page }) => {
    const slug = `${tag}-url`
    await createPost(tag, slug, 'published', { title: `${tag} Url post` })

    await page.goto(`/blog/${slug}`)

    expect(new URL(page.url()).pathname).toBe(`/blog/${slug}`)
    await expect(page.getByRole('heading', { level: 1, name: `${tag} Url post` })).toBeVisible()
  })

  test('should keep the same URL and content each time the post is opened (S04 AC03)', async ({
    page,
  }) => {
    const slug = `${tag}-stable`
    await createPost(tag, slug, 'published', { title: `${tag} Stable post` })
    const heading = page.getByRole('heading', { level: 1, name: `${tag} Stable post` })

    await page.goto(`/blog/${slug}`)
    await expect(heading).toBeVisible()
    await page.reload()
    await expect(heading).toBeVisible()
    await page.goto(`/blog/${slug}`)

    expect(new URL(page.url()).pathname).toBe(`/blog/${slug}`)
    await expect(heading).toBeVisible()
  })

  test('should show not found without a stack trace for an unknown slug (S04 AC02, S05 AC03)', async ({
    page,
  }) => {
    const response = await page.goto(`/blog/${tag}-no-such-post`)

    expect(response?.status()).toBe(404)
    // The text a visitor sees. The raw page of a dev server also holds internal data with paths.
    const visible = await page.locator('body').innerText()
    expect(visible).toContain('could not be found')
    expect(visible).not.toMatch(/node_modules|\sat\s.+\(.+:\d+:\d+\)/)
  })

  test('should get not found when a shared link is opened after the post is unpublished (S05 AC02)', async ({
    page,
    request,
  }) => {
    const slug = `${tag}-shared`
    const post = await createPost(tag, slug, 'published', { title: `${tag} Shared post` })
    await page.goto(`/blog/${slug}`)
    await expect(page.getByRole('heading', { level: 1, name: `${tag} Shared post` })).toBeVisible()

    await signInApi(request)
    const unpublished = await request.patch(`/api/posts/${post.id}`, {
      data: { _status: 'draft' },
    })
    expect(unpublished).toBeOK()

    const response = await page.goto(`/blog/${slug}`)

    expect(response?.status()).toBe(404)
  })

  test('should get not found for an administrator who opens a draft URL (S05 AC05)', async ({
    page,
  }) => {
    const slug = `${tag}-admin-draft`
    await createPost(tag, slug, 'draft')
    const login = await page.request.post('/api/users/login', {
      data: { email: admin.email, password: admin.password },
    })
    expect(login).toBeOK()

    const response = await page.goto(`/blog/${slug}`)

    expect(response?.status()).toBe(404)
  })
})

test.describe('visitor after the slug of a post changed', () => {
  test('should get not found at the old URL, show the post at the new URL and not redirect (S09 AC01 to AC04)', async ({
    page,
    request,
  }) => {
    const oldSlug = `${tag}-old`
    const newSlug = `${tag}-new`
    const post = await createPost(tag, oldSlug, 'published', { title: `${tag} Renamed post` })
    await page.goto(`/blog/${oldSlug}`)
    await expect(page.getByRole('heading', { level: 1, name: `${tag} Renamed post` })).toBeVisible()

    await signInApi(request)
    const renamed = await request.patch(`/api/posts/${post.id}`, { data: { slug: newSlug } })
    expect(renamed).toBeOK()

    const oldUrl = await page.request.get(`/blog/${oldSlug}`, { maxRedirects: 0 })
    expect(oldUrl.status()).toBe(404)
    expect(oldUrl.headers()['location']).toBeUndefined()

    await page.goto(`/blog/${newSlug}`)
    expect(new URL(page.url()).pathname).toBe(`/blog/${newSlug}`)
    await expect(page.getByRole('heading', { level: 1, name: `${tag} Renamed post` })).toBeVisible()
  })
})
