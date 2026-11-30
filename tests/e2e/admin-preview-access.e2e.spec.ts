import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { createPost } from './helpers/posts'

// CMS-F10-S03 (Restrict preview to admins) and S04 (Keep previews out of search).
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

async function createDraftPage(slug: string) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: {
      title: `${tag} ${slug}`,
      slug,
      _status: 'draft',
      layout: [{ blockType: 'hero', heading: `${tag} secret ${slug}` }],
    },
  })
}

const previewPath = (collection: 'pages' | 'posts', id: number | string) =>
  `/api/preview?collection=${collection}&id=${id}`

test.describe('Restrict preview to administrators (CMS-F10-S03)', () => {
  test('should send a visitor without a session to Sign In and show no draft (AC01, AC04, AC05)', async ({
    page,
  }) => {
    const doc = await createDraftPage(`${tag}-visitor`)

    await page.goto(previewPath('pages', doc.id))

    await expect(page).toHaveURL(/\/admin\/login/)
    await expect(page.getByLabel('Password')).toBeVisible()
    expect(await page.content()).not.toContain(`${tag} secret`)
  })

  test('should deny a request with no session or a session that is not valid (AC01, AC02)', async ({
    request,
  }) => {
    const page = await createDraftPage(`${tag}-denied`)
    const post = await createPost(tag, `${tag}-denied-post`, 'draft')

    for (const path of [previewPath('pages', page.id), previewPath('posts', post.id)]) {
      for (const cookie of [undefined, 'payload-token=not-a-real-token']) {
        const response = await request.get(path, {
          maxRedirects: 0,
          headers: cookie ? { cookie } : {},
        })

        expect(response.status()).toBe(307)
        expect(response.headers()['location']).toContain('/admin/login')
        expect(await response.text()).not.toContain(tag)
      }
    }
  })

  test('should open the preview for a signed-in administrator (AC03)', async ({ page }) => {
    const slug = `${tag}-admin`
    const doc = await createDraftPage(slug)
    await signIn(page)

    await page.goto(previewPath('pages', doc.id))

    await expect(page).toHaveURL(new RegExp(`/${slug}$`))
    await expect(page.getByRole('heading', { level: 1, name: `${tag} ${slug}` })).toBeVisible()
  })

  test('should not work as a shareable link, so a preview opened without a session fails (AC06)', async ({
    page,
    browser,
  }) => {
    const doc = await createDraftPage(`${tag}-share`)
    await signIn(page)
    await page.goto(`/admin/collections/pages/${doc.id}`)
    const link = await page.locator('#preview-button').getAttribute('href')

    // The link carries no token: it is the same for everybody and needs a session.
    expect(link).toBe(previewPath('pages', doc.id))
    const guest = await (await browser.newContext()).newPage()
    await guest.goto(link ?? '')

    await expect(guest).toHaveURL(/\/admin\/login/)
    expect(await guest.content()).not.toContain(`${tag} secret`)
  })
})

test.describe('Keep previews out of search (CMS-F10-S04)', () => {
  test('should never list a draft or a preview address in the sitemap (AC01, AC03)', async ({
    request,
  }) => {
    await createDraftPage(`${tag}-map`)
    await createPost(tag, `${tag}-map-post`, 'draft')

    const xml = await (await request.get('/sitemap.xml')).text()

    expect(xml).not.toContain(`${tag}-map`)
    expect(xml).not.toContain('/api/preview')
  })

  // The preview of a page is checked in admin-preview.e2e.spec.ts.
  test('should tell search engines not to index the preview of a post (AC02)', async ({ page }) => {
    const post = await createPost(tag, `${tag}-noindex-post`, 'draft', { withContent: true })
    await signIn(page)

    await page.goto(previewPath('posts', post.id))

    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  })

  test('should keep a saved draft of a page and a post hidden from visitors (AC04)', async ({
    request,
  }) => {
    await createDraftPage(`${tag}-hidden-page`)
    await createPost(tag, `${tag}-hidden-post`, 'draft')

    expect((await request.get(`/${tag}-hidden-page`)).status()).toBe(404)
    expect((await request.get(`/blog/${tag}-hidden-post`)).status()).toBe(404)
  })
})
