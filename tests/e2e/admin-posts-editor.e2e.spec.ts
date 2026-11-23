import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { POST_AUTHOR_TOO_LONG } from '../../src/lib/validation/post'
import type { Post } from '../../src/payload-types'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real posts. Every file name and slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/posts'
const CREATE_URL = `${LIST_URL}/create`
const POSTS_API = /\/api\/posts(\/|\?|$)/
const SAVE_DRAFT = 'Save Draft'

// A valid 1x1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

const toast = (page: Page, type: 'success' | 'error' | 'loading') =>
  page.locator(`[data-sonner-toast][data-type="${type}"]`).first()
const picker = (page: Page) => page.locator('.list-drawer')
const imageField = (page: Page) => page.locator('#field-featuredImage')

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  // Posts first: they point at media.
  await payload.delete({ collection: 'posts', where: { slug: { like: tag } } })
  await Promise.all([
    payload.delete({ collection: 'media', where: { filename: { like: tag } } }),
    admin?.remove(),
  ])
})

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

async function seedMedia(name: string) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'media',
    data: { alt: 'Test image' },
    file: { data: PNG, mimetype: 'image/png', name, size: PNG.length },
  })
}

async function createPost(
  slug: string,
  data: Partial<Pick<Post, 'author' | 'featuredImage'>> = {},
) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'posts',
    data: {
      title: `${tag} ${slug}`,
      slug,
      excerpt: 'A short excerpt.',
      _status: 'draft',
      ...data,
    },
  })
}

async function findBySlug(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'posts',
    where: { slug: { equals: slug } },
    draft: true,
    depth: 0,
    limit: 1,
  })
  return docs[0]
}

async function fillRequired(page: Page, slug: string, excerpt = 'A short excerpt.') {
  await page.getByLabel('Title').fill(`${tag} ${slug}`)
  await page.getByLabel('Slug').fill(slug)
  await page.getByLabel('Excerpt').fill(excerpt)
}

// Holds every save request (not reads) until the returned function is called, so the loading
// state can be checked without a fixed sleep.
async function holdSaves(page: Page) {
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(POSTS_API, async (route) => {
    if (route.request().method() !== 'GET') await gate
    await route.continue()
  })
  return release
}

// Delete sits in the "..." menu of the editor and asks for a confirmation.
async function openDeleteDialog(page: Page) {
  await page.locator('.doc-controls__popup .popup-button').click()
  await page.locator('#action-delete').click()
}

test.describe('signed-out access', () => {
  test('should send a signed-out visitor from the editor to the Sign In screen', async ({
    page,
  }) => {
    await page.goto(CREATE_URL)
    await expect(page).toHaveURL(/\/admin\/login/)
  })
})

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F04-S02-AC01: Create post opens a blank form', () => {
    test('should open a blank post form when the administrator clicks Create New', async ({
      page,
    }) => {
      await page.goto(LIST_URL)
      await page
        .getByRole('link', { name: /create new/i })
        .first()
        .click()

      await expect(page).toHaveURL(/\/admin\/collections\/posts\/create/)
      await expect(page.getByLabel('Title')).toHaveValue('')
      await expect(page.getByLabel('Slug')).toHaveValue('')
      await expect(page.getByLabel('Excerpt')).toHaveValue('')
    })

    test('should show a blank form even when posts already exist', async ({ page }) => {
      await createPost(`${tag}-existing`)
      await page.goto(CREATE_URL)

      await expect(page.getByLabel('Title')).toHaveValue('')
    })
  })

  test.describe('CMS-F04-S02-AC02: editor has Title, Slug, Excerpt and Content', () => {
    test('should show the four fields, with Title, Slug and Excerpt marked required', async ({
      page,
    }) => {
      await page.goto(CREATE_URL)

      await expect(page.getByLabel('Title')).toBeVisible()
      await expect(page.getByLabel('Slug')).toBeVisible()
      await expect(page.getByLabel('Excerpt')).toBeVisible()
      await expect(page.locator('label', { hasText: 'Content' })).toBeVisible()
      for (const name of ['Title', 'Slug', 'Excerpt']) {
        await expect(page.locator('label', { hasText: name }).getByText('*')).toBeVisible()
      }
    })

    test('should convert a typed slug to lowercase with hyphens', async ({ page }) => {
      await page.goto(CREATE_URL)
      await page.getByLabel('Slug').fill('My Post')

      await expect(page.getByLabel('Slug')).toHaveValue('my-post')
    })
  })

  test.describe('CMS-F04-S02-AC03 and AC04: Save Draft stores the post as a draft', () => {
    test('should store the post with a Draft state when the administrator clicks Save Draft', async ({
      page,
    }) => {
      const slug = `${tag}-draft`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toMatchObject({
        title: `${tag} ${slug}`,
        excerpt: 'A short excerpt.',
        _status: 'draft',
      })
    })

    test('should show an error and store nothing when the title is empty', async ({ page }) => {
      const slug = `${tag}-no-title`
      await page.goto(CREATE_URL)
      await page.getByLabel('Slug').fill(slug)
      await page.getByLabel('Excerpt').fill('An excerpt.')

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page).toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toBeUndefined()
    })

    test('should show an error and store nothing when the excerpt is empty', async ({ page }) => {
      const slug = `${tag}-no-excerpt`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug, '')

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page).toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toBeUndefined()
    })

    test('should show an error when the slug is already used by another post', async ({ page }) => {
      const slug = `${tag}-dup`
      await createPost(slug)
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page.getByText(/already used by another post/)).toBeVisible()
    })
  })

  test.describe('CMS-F04-S05-AC01 and AC05: featured image', () => {
    test('should store the image reference when an image is chosen from Media', async ({
      page,
    }) => {
      const name = `${tag}-pick.png`
      const media = await seedMedia(name)
      const slug = `${tag}-with-image`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)

      await imageField(page).locator('.upload__listToggler').click()
      await picker(page).locator('input[type="search"], .search-filter__input').first().fill(name)
      await picker(page).locator('tbody tr', { hasText: name }).getByText(name).first().click()
      await expect(picker(page)).toBeHidden()
      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toMatchObject({ featuredImage: media.id })
    })

    test('should save a post with no image', async ({ page }) => {
      const slug = `${tag}-no-image`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect((await findBySlug(slug)).featuredImage ?? null).toBeNull()
    })
  })

  test.describe('CMS-F04-S05-AC04: image deleted later', () => {
    test('should show the post without an image and a warning on the field', async ({ page }) => {
      const media = await seedMedia(`${tag}-gone.png`)
      const doc = await createPost(`${tag}-image-gone`, { featuredImage: media.id })
      const payload = await getPayload({ config })
      await payload.delete({ collection: 'media', id: media.id })

      await page.goto(`${LIST_URL}/${doc.id}`)

      expect((await findBySlug(`${tag}-image-gone`)).featuredImage ?? null).toBeNull()
      await expect(imageField(page)).not.toContainText(`${tag}-gone.png`)
      await expect(imageField(page)).toContainText(/deleted from Media/i)
    })
  })

  test.describe('CMS-F04-S05-AC02 and AC03: author', () => {
    test('should save a post without an author', async ({ page }) => {
      const slug = `${tag}-no-author`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect(await findBySlug(slug)).toBeDefined()
    })

    test('should save an author of exactly 80 characters', async ({ page }) => {
      const slug = `${tag}-author-80`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)
      await page.getByLabel('Author').fill('a'.repeat(80))

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page).not.toHaveURL(/\/create/)
      expect((await findBySlug(slug)).author).toHaveLength(80)
    })

    test('should show an error and store nothing for an author of 81 characters', async ({
      page,
    }) => {
      const slug = `${tag}-author-81`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)
      await page.getByLabel('Author').fill('a'.repeat(81))

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page.getByText(POST_AUTHOR_TOO_LONG).first()).toBeVisible()
      expect(await findBySlug(slug)).toBeUndefined()
    })
  })

  test.describe('CMS-F04-S07-AC01: editor shows the saved values', () => {
    test('should show the saved values when the administrator opens a post', async ({ page }) => {
      const doc = await createPost(`${tag}-open`, { author: 'Jane Writer' })
      await page.goto(`${LIST_URL}?search=${tag}-open`)

      await page
        .locator('table tbody tr', { hasText: `${tag}-open` })
        .getByRole('link')
        .first()
        .click()

      await expect(page).toHaveURL(new RegExp(`${LIST_URL}/${doc.id}`))
      await expect(page.getByLabel('Title')).toHaveValue(`${tag} ${tag}-open`)
      await expect(page.getByLabel('Slug')).toHaveValue(`${tag}-open`)
      await expect(page.getByLabel('Excerpt')).toHaveValue('A short excerpt.')
      await expect(page.getByLabel('Author')).toHaveValue('Jane Writer')
    })
  })

  test.describe('CMS-F04-S07-AC02: no SEO or categories field yet', () => {
    test('should not show SEO or categories and tags fields', async ({ page }) => {
      await page.goto(CREATE_URL)

      await expect(page.locator('label', { hasText: /SEO/ })).toHaveCount(0)
      await expect(page.locator('label', { hasText: /categor|tags/i })).toHaveCount(0)
    })
  })

  test.describe('CMS-F04-S07-AC03: Cancel leads back to the list', () => {
    test('should open the Post List when the administrator clicks Cancel', async ({ page }) => {
      const doc = await createPost(`${tag}-cancel`)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await page.getByRole('link', { name: 'Cancel' }).click()

      await expect(page).toHaveURL(new RegExp(`${LIST_URL}(\\?|$)`))
      await expect(page.getByRole('heading', { name: 'Posts', level: 1 })).toBeVisible()
    })

    test('should open the Post List from a new post when the administrator clicks Cancel', async ({
      page,
    }) => {
      await page.goto(CREATE_URL)

      await page.getByRole('link', { name: 'Cancel' }).click()

      await expect(page).toHaveURL(new RegExp(`${LIST_URL}(\\?|$)`))
    })
  })

  test.describe('CMS-F04-S07-AC04: save stores the changes', () => {
    test('should store the changes when the administrator saves an existing post', async ({
      page,
    }) => {
      const slug = `${tag}-edit`
      const doc = await createPost(slug)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.getByLabel('Title').fill(`${tag} Changed`)
      await page.getByLabel('Author').fill('New Author')

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(toast(page, 'success')).toBeVisible()
      await expect.poll(async () => (await findBySlug(slug)).title).toBe(`${tag} Changed`)
      expect((await findBySlug(slug)).author).toBe('New Author')
    })
  })

  test.describe('CMS-F04-S10: delete', () => {
    test('should delete the post only after the administrator confirms (AC01)', async ({
      page,
    }) => {
      const slug = `${tag}-confirm`
      const doc = await createPost(slug)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await openDeleteDialog(page)
      await expect(page.locator('#confirm-action')).toBeVisible()
      expect(await findBySlug(slug)).toBeDefined()
      await page.locator('#confirm-action').click()

      await expect.poll(() => findBySlug(slug)).toBeUndefined()
    })

    test('should keep the post when the administrator cancels (AC02)', async ({ page }) => {
      const slug = `${tag}-keep`
      const doc = await createPost(slug)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await openDeleteDialog(page)
      await page.locator('#confirm-cancel').click()

      await expect(page.locator('#confirm-action')).toBeHidden()
      expect(await findBySlug(slug)).toBeDefined()
      await expect(page).toHaveURL(new RegExp(`${LIST_URL}/${doc.id}`))
    })

    test('should delete for good, with no trash or restore (AC03)', async ({ page }) => {
      const slug = `${tag}-forever`
      const doc = await createPost(slug)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await openDeleteDialog(page)
      await expect(page.locator('#delete-forever')).toHaveCount(0)
      await page.locator('#confirm-action').click()

      await expect.poll(() => findBySlug(slug)).toBeUndefined()
    })
  })

  test.describe('CMS-F04-S13-AC02: loading state', () => {
    test('should show a loading message and block a second save while a draft is saving', async ({
      page,
    }) => {
      const doc = await createPost(`${tag}-loading`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      const release = await holdSaves(page)
      await page.getByLabel('Title').fill(`${tag} Slow save`)

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(page.getByText('Submitting...')).toBeVisible()
      await expect(page.getByRole('button', { name: SAVE_DRAFT })).toBeDisabled()
      release()
      await expect(toast(page, 'success')).toBeVisible()
    })
  })

  test.describe('CMS-F04-S13-AC03: saved confirmation', () => {
    test('should confirm a new post when the administrator saves a draft', async ({ page }) => {
      await page.goto(CREATE_URL)
      await fillRequired(page, `${tag}-toast`)

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(toast(page, 'success')).toContainText(/successfully created/i)
    })

    test('should confirm a change when the administrator saves an existing post', async ({
      page,
    }) => {
      const doc = await createPost(`${tag}-toast-edit`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.getByLabel('Title').fill(`${tag} Changed`)

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(toast(page, 'success')).toContainText(/success/i)
    })
  })

  test.describe('CMS-F04-S13-AC04: error message', () => {
    test('should show an error message when the save request fails', async ({ page }) => {
      const doc = await createPost(`${tag}-save-fails`)
      await page.goto(`${LIST_URL}/${doc.id}`)
      await page.route(POSTS_API, (route) =>
        route.request().method() === 'GET' ? route.continue() : route.abort(),
      )
      await page.getByLabel('Title').fill(`${tag} Never saved`)

      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(toast(page, 'error')).toBeVisible()
      expect((await findBySlug(`${tag}-save-fails`)).title).toBe(doc.title)
    })
  })
})
