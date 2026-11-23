import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { POST_CONTENT_REQUIRED } from '../../src/lib/validation/post'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { createPost, findPost } from './helpers/posts'

let admin: TestAdmin
// Unique per run, so the specs never clash with real posts. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/posts'
const PUBLISH = 'Publish changes'

test.beforeAll(async () => {
  admin = await createTestAdmin()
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

const status = async (slug: string) => (await findPost(slug))?._status

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('should set the post to Published when the administrator clicks Publish (CMS-F04-S08-AC01)', async ({
    page,
  }) => {
    const slug = `${tag}-publish`
    const doc = await createPost(tag, slug, 'draft', { withContent: true })
    await page.goto(`${LIST_URL}/${doc.id}`)

    await page.getByRole('button', { name: PUBLISH }).click()

    await expect.poll(() => status(slug)).toBe('published')
  })

  test('should keep the post a draft and show an error when it has no content (CMS-F04-S08-AC04)', async ({
    page,
  }) => {
    const slug = `${tag}-nocontent`
    const doc = await createPost(tag, slug, 'draft')
    await page.goto(`${LIST_URL}/${doc.id}`)

    await page.getByRole('button', { name: PUBLISH }).click()

    await expect(page.getByText(POST_CONTENT_REQUIRED).first()).toBeVisible()
    expect(await status(slug)).toBe('draft')
  })

  test('should keep the post a draft and show an error when the request fails (CMS-F04-S08-AC04)', async ({
    page,
  }) => {
    const slug = `${tag}-network`
    const doc = await createPost(tag, slug, 'draft')
    await page.goto(`${LIST_URL}/${doc.id}`)
    await page.route('**/api/posts/**', (route) => route.abort())

    await page.getByRole('button', { name: PUBLISH }).click()

    await expect(page.locator('[data-sonner-toast][data-type="error"]').first()).toBeVisible()
    expect(await status(slug)).toBe('draft')
  })

  test('should set the published date to today on the first publish (CMS-F04-S06-AC02)', async ({
    page,
  }) => {
    const slug = `${tag}-first`
    const doc = await createPost(tag, slug, 'draft', { withContent: true })
    await page.goto(`${LIST_URL}/${doc.id}`)

    await page.getByRole('button', { name: PUBLISH }).click()

    await expect.poll(async () => (await findPost(slug))?.publishedAt).toBeTruthy()
    const stored = (await findPost(slug))?.publishedAt as string
    expect(stored.slice(0, 10)).toBe(new Date().toISOString().slice(0, 10))
  })

  test('should not show a published date for a post that was never published (CMS-F04-S06-AC04)', async ({
    page,
  }) => {
    const doc = await createPost(tag, `${tag}-undated`, 'draft')

    await page.goto(`${LIST_URL}/${doc.id}`)

    await expect(page.getByLabel('Title')).toBeVisible()
    await expect(page.locator('#field-publishedAt')).toHaveCount(0)
  })

  test('should show the stored published date in the editor and the list (CMS-F04-S06-AC03, AC05)', async ({
    page,
  }) => {
    const slug = `${tag}-dated`
    const doc = await createPost(tag, slug, 'published', {
      publishedAt: '2026-03-01T00:00:00.000Z',
    })

    await page.goto(`${LIST_URL}/${doc.id}`)
    await expect(page.locator('#field-publishedAt')).toBeVisible()
    await expect(page.locator('#field-publishedAt')).toHaveValue(/Mar 1, 2026/)

    await page.goto(`${LIST_URL}?search=${tag}-dated`)
    await expect(page.getByRole('row').filter({ hasText: `${tag}-dated` })).toContainText(
      'Mar 1, 2026',
    )
  })

  test('should keep the first published date when the post is unpublished and published again (CMS-F04-S06-AC01)', async () => {
    const slug = `${tag}-again`
    const doc = await createPost(tag, slug, 'published', {
      publishedAt: '2026-03-01T00:00:00.000Z',
    })
    const payload = await getPayload({ config })

    await payload.update({ collection: 'posts', id: doc.id, data: { _status: 'draft' } })
    await payload.update({ collection: 'posts', id: doc.id, data: { _status: 'published' } })

    expect((await findPost(slug))?.publishedAt).toBe('2026-03-01T00:00:00.000Z')
  })

  test('should make the post a draft when the administrator clicks Unpublish (CMS-F04-S09-AC01)', async ({
    page,
  }) => {
    const slug = `${tag}-unpublish`
    const doc = await createPost(tag, slug, 'published')
    await page.goto(`${LIST_URL}/${doc.id}`)

    await page.getByRole('button', { name: 'Unpublish', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click()

    await expect.poll(() => status(slug)).toBe('draft')
  })
})
