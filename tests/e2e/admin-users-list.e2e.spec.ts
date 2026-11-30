import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the spec never clashes with real users. Every seeded email starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`
const editorEmail = `${tag}-editor@example.test`
const otherAdminEmail = `${tag}-admin@example.test`

const LIST_URL = '/admin/collections/users'

test.beforeAll(async () => {
  admin = await createTestAdmin()
  const payload = await getPayload({ config })
  const password = randomBytes(24).toString('hex')
  await payload.create({
    collection: 'users',
    data: { email: editorEmail, password, role: 'editor' },
  })
  await payload.create({
    collection: 'users',
    data: { email: otherAdminEmail, password, role: 'administrator' },
  })
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await Promise.all([
    payload.delete({ collection: 'users', where: { email: { like: tag } } }),
    admin?.remove(),
  ])
})

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

const rowFor = (page: Page, email: string) => page.locator('table tbody tr', { hasText: email })

test.describe('signed-out access (CMS-F12-S01-AC03)', () => {
  test('should send a signed-out visitor to the Sign In screen', async ({ page }) => {
    await page.goto(LIST_URL)
    await expect(page).toHaveURL(/\/admin\/login/)
  })
})

test.describe('Users list (CMS-F12-S01)', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('should show each user with a role column (AC01)', async ({ page }) => {
    await page.goto(`${LIST_URL}?limit=100`)

    await expect(page.locator('table thead')).toContainText('Role')
    await expect(rowFor(page, editorEmail)).toContainText('Editor')
    await expect(rowFor(page, otherAdminEmail)).toContainText('Administrator')
  })

  test('should show the signed-in administrator in the list (AC02)', async ({ page }) => {
    await page.goto(`${LIST_URL}?limit=100`)

    await expect(rowFor(page, admin.email)).toContainText('Administrator')
  })

  test('should load the list for a signed-in administrator (AC03)', async ({ page }) => {
    const response = await page.goto(LIST_URL)

    expect(response?.ok()).toBe(true)
    await expect(page).toHaveURL(/\/admin\/collections\/users/)
    await expect(page.locator('table tbody tr').first()).toBeVisible()
  })
})
