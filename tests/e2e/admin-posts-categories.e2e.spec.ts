import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real data. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/posts'
const CREATE_URL = `${LIST_URL}/create`
const SAVE_DRAFT = 'Save Draft'

const toast = (page: Page, type: 'success' | 'error' | 'loading') =>
  page.locator(`[data-sonner-toast][data-type="${type}"]`).first()

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'posts', where: { slug: { like: tag } } })
  await Promise.all([
    payload.delete({ collection: 'categories', where: { slug: { like: tag } } }),
    admin?.remove(),
  ])
})

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

async function createCategory(slug: string) {
  const payload = await getPayload({ config })
  return payload.create({ collection: 'categories', data: { name: `${tag} ${slug}`, slug } })
}

async function createPost(slug: string, categories: number[] = []) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'posts',
    data: {
      title: `${tag} ${slug}`,
      slug,
      excerpt: 'A short excerpt.',
      categories,
      _status: 'draft',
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

async function fillRequired(page: Page, slug: string) {
  await page.getByLabel('Title').fill(`${tag} ${slug}`)
  await page.getByLabel('Slug').fill(slug)
  await page.getByLabel('Excerpt').fill('A short excerpt.')
}

// Opens the Categories picker and chooses an option by its name.
async function pickCategory(page: Page, name: string) {
  await page.locator('#field-categories').click()
  await page.getByRole('option', { name }).click()
}

const idsOf = (categories: unknown) => (categories as number[] | undefined) ?? []

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F11-S04-AC01: picked categories are saved with the post', () => {
    test('should save the picked category with the post when the administrator clicks Save Draft', async ({
      page,
    }) => {
      const category = await createCategory(`${tag}-one`)
      const slug = `${tag}-with-one`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)
      await pickCategory(page, category.name)
      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(toast(page, 'success')).toBeVisible()
      expect(idsOf((await findBySlug(slug)).categories)).toEqual([category.id])
    })

    test('should show the saved category when the administrator opens the post again', async ({
      page,
    }) => {
      const category = await createCategory(`${tag}-again`)
      const post = await createPost(`${tag}-again-post`, [category.id])
      await page.goto(`${LIST_URL}/${post.id}`)

      await expect(page.locator('#field-categories')).toContainText(category.name)
    })
  })

  test.describe('CMS-F11-S04-AC02 and AC04: a post can have zero categories', () => {
    test('should save a new post without any category', async ({ page }) => {
      const slug = `${tag}-none`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)
      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(toast(page, 'success')).toBeVisible()
      expect(idsOf((await findBySlug(slug)).categories)).toEqual([])
    })

    test('should save the post when the administrator removes its only category', async ({
      page,
    }) => {
      const category = await createCategory(`${tag}-remove`)
      const post = await createPost(`${tag}-remove-post`, [category.id])
      await page.goto(`${LIST_URL}/${post.id}`)
      await page.locator('#field-categories .multi-value-remove__button').click()
      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(toast(page, 'success')).toBeVisible()
      expect(idsOf((await findBySlug(`${tag}-remove-post`)).categories)).toEqual([])
    })
  })

  test.describe('CMS-F11-S04-AC03: a post can have many categories', () => {
    test('should save two picked categories with the post', async ({ page }) => {
      const first = await createCategory(`${tag}-many-a`)
      const second = await createCategory(`${tag}-many-b`)
      const slug = `${tag}-with-many`
      await page.goto(CREATE_URL)
      await fillRequired(page, slug)
      await pickCategory(page, first.name)
      await pickCategory(page, second.name)
      await page.getByRole('button', { name: SAVE_DRAFT }).click()

      await expect(toast(page, 'success')).toBeVisible()
      expect(idsOf((await findBySlug(slug)).categories).sort()).toEqual(
        [first.id, second.id].sort(),
      )
    })
  })
})
