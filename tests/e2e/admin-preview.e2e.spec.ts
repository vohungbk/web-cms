import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { createPost } from './helpers/posts'

// CMS-F10-S01 (Open preview), S02 (Preview banner) and S05 (Close preview).
let admin: TestAdmin
// Unique per run, so the specs never clash with real content. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await Promise.all([
    payload.delete({ collection: 'pages', where: { slug: { like: tag } } }),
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

const hero = (heading: string) => [{ blockType: 'hero' as const, heading }]

async function createPage(slug: string, status: 'draft' | 'published', title = `${tag} ${slug}`) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: { title, slug, _status: status, layout: hero(`${title} hero`) },
  })
}

// Saves a new draft on top of a published page, as the editor's Save draft does.
async function saveDraft(id: number | string, title: string) {
  const payload = await getPayload({ config })
  await payload.update({
    collection: 'pages',
    id,
    data: { title, _status: 'draft' },
    draft: true,
  })
}

// Clicks the Preview button of the editor and returns the page it opens in a new tab.
async function clickPreview(page: Page) {
  const [popup] = await Promise.all([
    page.waitForEvent('popup'),
    page.locator('#preview-button').click(),
  ])
  await popup.waitForLoadState()
  return popup
}

async function openPreview(page: Page, collection: 'pages' | 'posts', id: number | string) {
  await page.goto(`/admin/collections/${collection}/${id}`)
  return clickPreview(page)
}

test.describe('Open preview (CMS-F10-S01)', () => {
  test('should show the saved draft of a page in the public layout (AC01, AC03)', async ({
    page,
  }) => {
    const doc = await createPage(`${tag}-draft`, 'draft')
    await signIn(page)

    const preview = await openPreview(page, 'pages', doc.id)

    await expect(preview).toHaveURL(new RegExp(`/${tag}-draft$`))
    await expect(
      preview.getByRole('heading', { level: 1, name: `${tag} ${tag}-draft` }),
    ).toBeVisible()
    await expect(preview.getByRole('navigation', { name: 'Main' })).toBeVisible()
    await expect(preview.getByRole('banner')).toBeVisible()
  })

  test('should show the saved draft of a post in the public layout (AC01, AC03)', async ({
    page,
  }) => {
    const post = await createPost(tag, `${tag}-post`, 'draft', { withContent: true })
    await signIn(page)

    const preview = await openPreview(page, 'posts', post.id)

    await expect(preview).toHaveURL(new RegExp(`/blog/${tag}-post$`))
    await expect(
      preview.getByRole('heading', { level: 1, name: `${tag} ${tag}-post` }),
    ).toBeVisible()
    await expect(preview.getByRole('navigation', { name: 'Main' })).toBeVisible()
  })

  test('should show the saved draft and not the published copy of a live page (AC01)', async ({
    page,
    browser,
  }) => {
    const slug = `${tag}-live-draft`
    const doc = await createPage(slug, 'published', `${tag} Published title`)
    await saveDraft(doc.id, `${tag} Draft title`)
    await signIn(page)

    const preview = await openPreview(page, 'pages', doc.id)
    const visitor = await (await browser.newContext()).newPage()
    await visitor.goto(`/${slug}`)

    await expect(
      preview.getByRole('heading', { level: 1, name: `${tag} Draft title` }),
    ).toBeVisible()
    await expect(
      visitor.getByRole('heading', { level: 1, name: `${tag} Published title` }),
    ).toBeVisible()
  })

  test('should not show edits that are not saved (AC02)', async ({ page }) => {
    const doc = await createPage(`${tag}-unsaved`, 'draft', `${tag} Saved title`)
    await signIn(page)
    await page.goto(`/admin/collections/pages/${doc.id}`)
    await page.locator('#field-title').fill(`${tag} Unsaved title`)

    const popup = await clickPreview(page)

    await expect(popup.getByRole('heading', { level: 1, name: `${tag} Saved title` })).toBeVisible()
    await expect(popup.getByText(`${tag} Unsaved title`)).toHaveCount(0)
  })

  test('should keep a draft hidden from visitors, with or without the preview address (R7)', async ({
    request,
  }) => {
    const doc = await createPage(`${tag}-hidden`, 'draft')

    expect((await request.get(`/${tag}-hidden`)).status()).toBe(404)
    const preview = await request.get(`/api/preview?collection=pages&id=${doc.id}`, {
      maxRedirects: 0,
    })
    expect(preview.headers()['location']).toContain('/admin/login')
    expect((await request.get(`/${tag}-hidden`)).status()).toBe(404)
  })

  test('should send the administrator to Sign In when the session ends while previewing (E1)', async ({
    page,
  }) => {
    const doc = await createPage(`${tag}-expired`, 'draft')
    await signIn(page)
    const preview = await openPreview(page, 'pages', doc.id)

    await preview.context().clearCookies({ name: 'payload-token' })
    await preview.reload()

    await expect(preview).toHaveURL(/\/admin\/login/)
  })

  test('should tell search engines not to index the preview', async ({ page }) => {
    const doc = await createPage(`${tag}-noindex`, 'draft')
    await signIn(page)

    const preview = await openPreview(page, 'pages', doc.id)

    await expect(preview.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  })
})

test.describe('Preview banner (CMS-F10-S02)', () => {
  test('should show a banner in view without scrolling when the preview opens (AC01, AC02)', async ({
    page,
  }) => {
    const doc = await createPage(`${tag}-banner`, 'draft')
    await signIn(page)

    const preview = await openPreview(page, 'pages', doc.id)

    const banner = preview.getByTestId('preview-banner')
    await expect(banner).toContainText('Preview')
    await expect(banner).toBeInViewport({ ratio: 1 })
    await expect(banner.getByRole('button', { name: 'Close preview' })).toBeVisible()
  })

  test('should show no banner on a live page for a visitor or a signed-in administrator (AC03)', async ({
    page,
    browser,
  }) => {
    const slug = `${tag}-banner-live`
    await createPage(slug, 'published')
    const visitor = await (await browser.newContext()).newPage()
    await signIn(page)

    await visitor.goto(`/${slug}`)
    await page.goto(`/${slug}`)

    await expect(visitor.getByTestId('preview-banner')).toHaveCount(0)
    await expect(page.getByTestId('preview-banner')).toHaveCount(0)
    await expect(visitor.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0)
  })
})

test.describe('Close preview (CMS-F10-S05)', () => {
  test('should return to the editor of the same item (AC01, AC03)', async ({ page }) => {
    const doc = await createPage(`${tag}-close`, 'draft')
    await signIn(page)
    const preview = await openPreview(page, 'pages', doc.id)

    await preview.getByRole('button', { name: 'Close preview' }).click()

    await expect(preview).toHaveURL(new RegExp(`/admin/collections/pages/${doc.id}$`))
    await expect(preview.locator('#field-title')).toHaveValue(`${tag} ${tag}-close`)
  })

  test('should keep the work of the editor intact (AC02)', async ({ page }) => {
    const doc = await createPage(`${tag}-intact`, 'draft')
    await signIn(page)
    await page.goto(`/admin/collections/pages/${doc.id}`)
    await page.locator('#field-title').fill(`${tag} Work in progress`)
    const popup = await clickPreview(page)

    await popup.getByRole('button', { name: 'Close preview' }).click()

    await expect(page.locator('#field-title')).toHaveValue(`${tag} Work in progress`)
    const payload = await getPayload({ config })
    const saved = await payload.findByID({ collection: 'pages', id: doc.id, draft: true })
    expect(saved.title).toBe(`${tag} ${tag}-intact`)
  })

  test('should show the public page again, without the draft, after closing', async ({ page }) => {
    const slug = `${tag}-after-close`
    const doc = await createPage(slug, 'draft')
    await signIn(page)
    const preview = await openPreview(page, 'pages', doc.id)

    await preview.getByRole('button', { name: 'Close preview' }).click()
    await expect(preview).toHaveURL(/\/admin\/collections\/pages\//)
    const response = await preview.goto(`/${slug}`)

    expect(response?.status()).toBe(404)
  })
})
