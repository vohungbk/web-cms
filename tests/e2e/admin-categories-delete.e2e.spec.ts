import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the specs never clash with real data. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/categories'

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

async function categoryExists(slug: string) {
  const payload = await getPayload({ config })
  const { totalDocs } = await payload.count({
    collection: 'categories',
    where: { slug: { equals: slug } },
  })
  return totalDocs > 0
}

// Delete sits in the "..." menu of the editor and asks for a confirmation.
async function openDeleteDialog(page: Page) {
  await page.locator('.doc-controls__popup .popup-button').click()
  await page.locator('#action-delete').click()
}

test.describe('signed-in administrator', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe('CMS-F11-S05-AC01: confirmed delete removes the category', () => {
    test('should delete the category when the administrator confirms', async ({ page }) => {
      const slug = `${tag}-delete`
      const doc = await createCategory(slug)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await openDeleteDialog(page)
      await expect(page.locator('#confirm-action')).toBeVisible()
      expect(await categoryExists(slug)).toBe(true)
      await page.locator('#confirm-action').click()

      await expect.poll(() => categoryExists(slug)).toBe(false)
    })
  })

  test.describe('CMS-F11-S05-AC02: cancelled delete keeps the category', () => {
    test('should keep the category when the administrator cancels', async ({ page }) => {
      const slug = `${tag}-keep`
      const doc = await createCategory(slug)
      await page.goto(`${LIST_URL}/${doc.id}`)

      await openDeleteDialog(page)
      await page.locator('#confirm-cancel').click()

      await expect(page.locator('#confirm-action')).toBeHidden()
      expect(await categoryExists(slug)).toBe(true)
      await expect(page).toHaveURL(new RegExp(`${LIST_URL}/${doc.id}`))
    })
  })

  test.describe('CMS-F11-S05-AC03: a deleted category leaves its posts', () => {
    test('should remove the category from its posts and keep the posts', async ({ page }) => {
      const payload = await getPayload({ config })
      const used = await createCategory(`${tag}-used`)
      const other = await createCategory(`${tag}-other`)
      const post = await payload.create({
        collection: 'posts',
        data: {
          title: `${tag} used post`,
          slug: `${tag}-used-post`,
          excerpt: 'A short excerpt.',
          categories: [used.id, other.id],
          _status: 'draft',
        },
      })
      await page.goto(`${LIST_URL}/${used.id}`)

      await openDeleteDialog(page)
      await page.locator('#confirm-action').click()
      await expect.poll(() => categoryExists(`${tag}-used`)).toBe(false)

      const kept = await payload.findByID({
        collection: 'posts',
        id: post.id,
        draft: true,
        depth: 0,
      })
      expect(kept.title).toBe(`${tag} used post`)
      expect(kept.categories).toEqual([other.id])
    })
  })
})
