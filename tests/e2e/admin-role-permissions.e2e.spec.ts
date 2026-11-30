import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, createTestEditor, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
let editor: TestAdmin
// Unique per run, so the spec never clashes with real content. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

test.beforeAll(async () => {
  admin = await createTestAdmin()
  editor = await createTestEditor()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await Promise.all([
    payload.delete({ collection: 'services', where: { slug: { like: tag } } }),
    payload.delete({ collection: 'categories', where: { slug: { like: tag } } }),
    admin?.remove(),
    editor?.remove(),
  ])
})

async function signInAs(page: Page, user: TestAdmin) {
  const response = await page.request.post('/api/users/login', {
    data: { email: user.email, password: user.password },
  })
  expect(response).toBeOK()
}

const usersCount = async () =>
  (await (await getPayload({ config })).count({ collection: 'users' })).totalDocs

test.describe('an editor manages content (CMS-F12-S03-AC01)', () => {
  test('should let an editor create, edit and delete a service and a category', async ({
    page,
  }) => {
    await signInAs(page, editor)

    const created = await page.request.post('/api/services', {
      data: { title: `${tag} Service`, slug: `${tag}-service`, summary: 'A short summary.' },
    })
    expect(created.status()).toBe(201)
    const { doc } = await created.json()

    const updated = await page.request.patch(`/api/services/${doc.id}`, {
      data: { title: `${tag} Renamed` },
    })
    expect(updated.status()).toBe(200)

    const category = await page.request.post('/api/categories', {
      data: { name: `${tag} Category`, slug: `${tag}-category` },
    })
    expect(category.status()).toBe(201)

    const removed = await page.request.delete(`/api/services/${doc.id}`)
    expect(removed.status()).toBe(200)
  })

  test('should let an editor open the account page and the content lists', async ({ page }) => {
    await signInAs(page, editor)

    await page.goto('/admin/account')
    await expect(page.locator('#field-email')).toHaveValue(editor.email)

    await page.goto('/admin/collections/services')
    await expect(page.locator('table, .collection-list').first()).toBeVisible()
  })
})

test.describe('an editor is refused on the server (CMS-F12-S03-AC02, AC03, AC05)', () => {
  test('should refuse an editor to create a user and leave the users unchanged', async ({
    page,
  }) => {
    await signInAs(page, editor)
    const before = await usersCount()

    const response = await page.request.post('/api/users', {
      data: { email: `${tag}-new@example.test`, password: 'x'.repeat(24), role: 'editor' },
    })

    expect(response.status()).toBe(403)
    expect(await usersCount()).toBe(before)
  })

  test('should refuse an editor to delete another user', async ({ page }) => {
    await signInAs(page, editor)

    const response = await page.request.delete(`/api/users/${admin.id}`)

    expect(response.status()).toBe(403)
    const payload = await getPayload({ config })
    await expect(payload.findByID({ collection: 'users', id: admin.id })).resolves.toBeTruthy()
  })

  test('should show an editor only their own user record', async ({ page }) => {
    await signInAs(page, editor)

    const response = await page.request.get('/api/users?limit=100')

    expect(response.status()).toBe(200)
    const { docs } = await response.json()
    expect(docs.map((user: { id: number }) => user.id)).toEqual([editor.id])
  })

  test('should refuse an editor to read or save Site Settings', async ({ page }) => {
    await signInAs(page, editor)

    const read = await page.request.get('/api/globals/siteSettings')
    const save = await page.request.post('/api/globals/siteSettings', {
      data: { siteName: `${tag} Hacked` },
    })

    expect(read.status()).toBe(403)
    expect(save.status()).toBe(403)
    const settings = await (await getPayload({ config })).findGlobal({ slug: 'siteSettings' })
    expect(settings.siteName).not.toBe(`${tag} Hacked`)
  })

  test('should refuse an editor to read contact submissions', async ({ page }) => {
    await signInAs(page, editor)

    const response = await page.request.get('/api/contactSubmissions')

    expect(response.status()).toBe(403)
  })

  test('should ignore an editor who tries to raise their own role', async ({ page }) => {
    await signInAs(page, editor)

    await page.request.patch(`/api/users/${editor.id}`, { data: { role: 'administrator' } })

    const payload = await getPayload({ config })
    const user = await payload.findByID({ collection: 'users', id: editor.id })
    expect(user.role).toBe('editor')
  })

  test('should still let an administrator read Site Settings and the users', async ({ page }) => {
    await signInAs(page, admin)

    expect((await page.request.get('/api/globals/siteSettings')).status()).toBe(200)
    const users = await (await page.request.get('/api/users?limit=1')).json()
    expect(users.totalDocs).toBeGreaterThan(1)
  })

  test('should refuse a request without a session', async ({ request }) => {
    expect((await request.get('/api/users')).status()).toBe(403)
    expect((await request.get('/api/globals/siteSettings')).status()).toBe(403)
  })
})

test.describe('the admin screens are closed to an editor (CMS-F12-S03-AC04, AC05)', () => {
  test('should hide Users and Site Settings from the menu of an editor', async ({ page }) => {
    await signInAs(page, editor)
    await page.goto('/admin')

    await expect(page.getByRole('link', { name: 'Services' }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: 'Users', exact: true })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Site Settings' })).toHaveCount(0)
  })

  test('should not show the Users list to an editor who opens its address', async ({ page }) => {
    await signInAs(page, editor)

    await page.goto('/admin/collections/users')

    await expect(page.locator('table')).toHaveCount(0)
    await expect(page.getByText(editor.email)).toHaveCount(0)
  })

  test('should not show Site Settings to an editor who opens its address', async ({ page }) => {
    await signInAs(page, editor)

    await page.goto('/admin/globals/siteSettings')

    await expect(page.locator('#field-siteName')).toHaveCount(0)
  })
})
