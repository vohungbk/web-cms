import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { SLUG_INVALID, SLUG_REQUIRED, TITLE_REQUIRED } from '../../src/lib/validation/page'
import {
  POST_CONTENT_REQUIRED,
  POST_EXCERPT_REQUIRED,
  POST_EXCERPT_TOO_LONG,
  POST_SLUG_IN_USE,
} from '../../src/lib/validation/post'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real posts. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const CREATE_URL = '/admin/collections/posts/create'
const POSTS_API = '/api/posts'
const SAVE_DRAFT = 'Save Draft'

const paragraph = (text?: string) => ({
  type: 'paragraph',
  version: 1,
  format: '',
  indent: 0,
  direction: 'ltr' as const,
  children: text ? [{ type: 'text', version: 1, text, format: 0, mode: 'normal', style: '' }] : [],
})
const content = (...children: ReturnType<typeof paragraph>[]) => ({
  root: {
    type: 'root',
    version: 1,
    format: '' as const,
    indent: 0,
    direction: 'ltr' as const,
    children,
  },
})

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

async function createPost(slug: string, status: 'draft' | 'published' = 'draft') {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'posts',
    data: {
      title: `${tag} ${slug}`,
      slug,
      excerpt: 'An excerpt.',
      content: status === 'published' ? content(paragraph('Body.')) : undefined,
      _status: status,
    },
  })
}

async function findBySlug(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'posts',
    where: { slug: { equals: slug } },
    draft: true,
    limit: 1,
  })
  return docs[0]
}

async function fillAndSave(page: Page, title: string, slug: string, excerpt = 'An excerpt.') {
  await page.getByLabel('Title').fill(title)
  await page.getByLabel('Slug').fill(slug)
  await page.getByLabel('Excerpt').fill(excerpt)
  await page.getByRole('button', { name: SAVE_DRAFT }).click()
}

test.describe('post editor', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await page.goto(CREATE_URL)
  })

  test.describe('CMS-F04-S03-AC01 and AC02: empty title and slug', () => {
    test('should show a title, a slug and an excerpt error when all are empty', async ({
      page,
    }) => {
      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page.getByText(TITLE_REQUIRED).first()).toBeVisible()
      await expect(page.getByText(SLUG_REQUIRED).first()).toBeVisible()
      await expect(page.getByText(POST_EXCERPT_REQUIRED).first()).toBeVisible()
      await expect(page).toHaveURL(/\/create/)
    })

    test('should show only the slug error when only the slug is empty', async ({ page }) => {
      await fillAndSave(page, `${tag} No slug`, '')

      await expect(page.getByText(SLUG_REQUIRED).first()).toBeVisible()
      await expect(page.getByText(TITLE_REQUIRED)).toHaveCount(0)
    })

    test('should show a title error for a title with only spaces', async ({ page }) => {
      await fillAndSave(page, '   ', `${tag}-spaces`)

      await expect(page.getByText(TITLE_REQUIRED).first()).toBeVisible()
      expect(await findBySlug(`${tag}-spaces`)).toBeUndefined()
    })
  })

  test.describe('CMS-F04-S03-AC03: invalid slug format', () => {
    // The format rules are unit-tested; one slug here proves the error is wired to the field.
    test('should show a slug error for a slug with capitals, a space and a symbol', async ({
      page,
    }) => {
      await fillAndSave(page, `${tag} Format`, 'My Page!')

      await expect(page.getByText(SLUG_INVALID).first()).toBeVisible()
      await expect(page).toHaveURL(/\/create/)
    })

    test('should show a slug error for a slug with a slash', async ({ page }) => {
      await fillAndSave(page, `${tag} Slash`, 'a/b')

      await expect(page.getByText(SLUG_INVALID).first()).toBeVisible()
    })
  })

  test.describe('CMS-F04-S03-AC04: slug already used', () => {
    for (const status of ['draft', 'published'] as const) {
      test(`should reject a slug used by a ${status} post with a clear message`, async ({
        page,
      }) => {
        const slug = `${tag}-used-${status}`
        await createPost(slug, status)

        await fillAndSave(page, `${tag} Copy`, slug)

        await expect(page.getByText(POST_SLUG_IN_USE).first()).toBeVisible()
        await expect(page).toHaveURL(/\/create/)
      })
    }

    test('should keep the slug when the post being edited is saved again', async ({ page }) => {
      const slug = `${tag}-own`
      const doc = await createPost(slug)
      await page.goto(`/admin/collections/posts/${doc.id}`)

      await page.getByLabel('Title').fill(`${tag} Renamed`)
      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page.getByText(POST_SLUG_IN_USE)).toHaveCount(0)
      await expect.poll(async () => (await findBySlug(slug))?.title).toBe(`${tag} Renamed`)
    })
  })

  test.describe('CMS-F04-S03-AC06: correct the error and save again', () => {
    test('should save the post after the administrator fixes the errors', async ({ page }) => {
      const slug = `${tag}-fixed`
      await fillAndSave(page, '', 'My Page!')
      await expect(page.getByText(TITLE_REQUIRED).first()).toBeVisible()
      await expect(page.getByText(SLUG_INVALID).first()).toBeVisible()

      await fillAndSave(page, `${tag} Fixed`, slug)

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toMatchObject({ title: `${tag} Fixed`, _status: 'draft' })
    })

    test('should save a post after a used slug is replaced with a free one', async ({ page }) => {
      const used = `${tag}-taken`
      await createPost(used)
      await fillAndSave(page, `${tag} Retry`, used)
      await expect(page.getByText(POST_SLUG_IN_USE).first()).toBeVisible()

      await page.getByLabel('Slug').fill(`${tag}-free`)
      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(`${tag}-free`)).toBeDefined()
    })
  })

  test.describe('CMS-F04-S04-AC02, AC03 and AC04: excerpt', () => {
    test('should show an error and store nothing when the excerpt is over 300 characters', async ({
      page,
    }) => {
      const slug = `${tag}-long-excerpt`

      await fillAndSave(page, `${tag} Long`, slug, 'a'.repeat(301))

      await expect(page.getByText(POST_EXCERPT_TOO_LONG).first()).toBeVisible()
      expect(await findBySlug(slug)).toBeUndefined()
    })

    test('should store the post when the excerpt has exactly 300 characters', async ({ page }) => {
      const slug = `${tag}-max-excerpt`

      await fillAndSave(page, `${tag} Max`, slug, 'a'.repeat(300))

      await expect(page).not.toHaveURL(/\/create/)
      expect((await findBySlug(slug)).excerpt).toHaveLength(300)
    })
  })

  test.describe('CMS-F04-S04-AC01: content is required to publish', () => {
    test('should show an error and keep the post a draft when it is published without content', async ({
      page,
    }) => {
      const slug = `${tag}-publish-empty`
      const doc = await createPost(slug)
      await page.goto(`/admin/collections/posts/${doc.id}`)

      await page.getByRole('button', { name: 'Publish', exact: true }).click()

      await expect(page.getByText(POST_CONTENT_REQUIRED).first()).toBeVisible()
      expect((await findBySlug(slug))._status).toBe('draft')
    })

    test('should save a draft without content', async ({ page }) => {
      const slug = `${tag}-draft-empty`

      await fillAndSave(page, `${tag} Draft`, slug)

      await expect(page).not.toHaveURL(/\/create/)
      expect((await findBySlug(slug))._status).toBe('draft')
    })
  })
})

test.describe('CMS-F04-S03-AC05 and CMS-F04-S04-AC05: rules are checked on the server', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  const valid = (slug: string) => ({
    title: `${tag} API`,
    slug,
    excerpt: 'An excerpt.',
    _status: 'draft',
  })
  const post = (page: Page, data: Record<string, unknown>) => page.request.post(POSTS_API, { data })

  test('should reject an empty title', async ({ page }) => {
    const response = await post(page, { ...valid(`${tag}-api-title`), title: '' })

    expect(response.status()).toBe(400)
    expect(await findBySlug(`${tag}-api-title`)).toBeUndefined()
  })

  test('should reject an empty slug', async ({ page }) => {
    const response = await post(page, { ...valid(''), title: `${tag} API no slug` })

    expect(response.status()).toBe(400)
  })

  test('should reject an invalid draft', async ({ page }) => {
    const response = await post(page, { ...valid(`${tag}-API Bad!`) })

    expect(response.status()).toBe(400)
  })

  test('should reject a used slug', async ({ page }) => {
    const slug = `${tag}-api-used`
    await createPost(slug)

    const response = await post(page, valid(slug))

    expect(response.status()).toBe(400)
    expect(JSON.stringify(await response.json())).toContain(POST_SLUG_IN_USE)
  })

  test('should reject an excerpt over 300 characters', async ({ page }) => {
    const response = await post(page, { ...valid(`${tag}-api-long`), excerpt: 'a'.repeat(301) })

    expect(response.status()).toBe(400)
    expect(await findBySlug(`${tag}-api-long`)).toBeUndefined()
  })

  test('should reject publishing without content and keep the post a draft', async ({ page }) => {
    const slug = `${tag}-api-publish-empty`
    const response = await post(page, { ...valid(slug), _status: 'published' })

    expect(response.status()).toBe(400)
    expect(JSON.stringify(await response.json())).toContain(POST_CONTENT_REQUIRED)
    expect(await findBySlug(slug)).toBeUndefined()
  })

  test('should reject publishing with only an empty paragraph', async ({ page }) => {
    const response = await post(page, {
      ...valid(`${tag}-api-empty-paragraph`),
      content: content(paragraph()),
      _status: 'published',
    })

    expect(response.status()).toBe(400)
  })

  test('should accept a draft without content', async ({ page }) => {
    const response = await post(page, valid(`${tag}-api-draft`))

    expect(response.status()).toBe(201)
  })

  test('should accept publishing with content', async ({ page }) => {
    const slug = `${tag}-api-publish`
    const response = await post(page, {
      ...valid(slug),
      content: content(paragraph('Hello.')),
      _status: 'published',
    })

    expect(response.status()).toBe(201)
    expect((await findBySlug(slug))._status).toBe('published')
  })

  test('should deny a request without a session', async ({ request }) => {
    const response = await request.post(POSTS_API, { data: valid(`${tag}-api-anon`) })

    expect([401, 403]).toContain(response.status())
  })
})
