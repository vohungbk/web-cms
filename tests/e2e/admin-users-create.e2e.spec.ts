import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
// Unique per run, so the spec never clashes with real users. Every created email starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`
const emailFor = (name: string) => `${tag}-${name}@example.test`
const newPassword = () => randomBytes(24).toString('hex')

const CREATE_URL = '/admin/collections/users/create'
const FIELD_ERROR = '.field-error, .Toastify__toast--error'

test.beforeAll(async () => {
  admin = await createTestAdmin()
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

async function countUsers(email: string) {
  const payload = await getPayload({ config })
  const { totalDocs } = await payload.count({
    collection: 'users',
    where: { email: { equals: email } },
  })
  return totalDocs
}

async function fillForm(page: Page, email: string, role?: 'Administrator' | 'Editor') {
  const password = newPassword()
  await page.locator('#field-email').fill(email)
  await page.locator('#field-password').fill(password)
  await page.locator('#field-confirm-password').fill(password)
  if (role) {
    await page.locator('#field-role').click()
    await page.getByRole('option', { name: role, exact: true }).click()
  }
}

const save = (page: Page) => page.getByRole('button', { name: 'Save' }).click()

test.describe('User editor (CMS-F12-S02)', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await page.goto(CREATE_URL)
  })

  test('should show the Email and Role fields (AC01)', async ({ page }) => {
    await expect(page.locator('#field-email')).toBeVisible()
    await expect(page.locator('#field-role')).toBeVisible()
  })

  test('should offer the Administrator and Editor roles only (AC05)', async ({ page }) => {
    await page.locator('#field-role').click()

    await expect(page.getByRole('option')).toHaveText(['Administrator', 'Editor'])
  })

  test('should not have a role chosen when the form opens (AC04)', async ({ page }) => {
    await expect(page.locator('#field-role')).not.toContainText(/Administrator|Editor/)
  })

  for (const [name, email] of [
    ['empty', ''],
    ['invalid', 'user@'],
  ] as const) {
    test(`should show an error and store nothing when the email is ${name} (AC02)`, async ({
      page,
    }) => {
      await fillForm(page, email, 'Editor')
      await save(page)

      await expect(page.locator(FIELD_ERROR).first()).toBeVisible()
      await expect(page).toHaveURL(/\/users\/create/)
      if (email) expect(await countUsers(email)).toBe(0)
    })
  }

  test('should show an error when the email is already used, in any letter case (AC03)', async ({
    page,
  }) => {
    const email = emailFor('taken')
    const payload = await getPayload({ config })
    await payload.create({
      collection: 'users',
      data: { email, password: newPassword(), role: 'editor' },
    })

    await fillForm(page, email.toUpperCase(), 'Editor')
    await save(page)

    await expect(page.locator(FIELD_ERROR).first()).toBeVisible()
    await expect(page).toHaveURL(/\/users\/create/)
    expect(await countUsers(email)).toBe(1)
  })

  test('should show an error and store nothing when no role is chosen (AC04)', async ({ page }) => {
    const email = emailFor('norole')
    await fillForm(page, email)
    await save(page)

    await expect(page.locator(FIELD_ERROR).first()).toBeVisible()
    await expect(page).toHaveURL(/\/users\/create/)
    expect(await countUsers(email)).toBe(0)
  })

  test('should store the user with the chosen role when the values are valid (AC06)', async ({
    page,
  }) => {
    const email = emailFor('valid')
    await fillForm(page, email, 'Editor')
    await save(page)

    await expect(page).not.toHaveURL(/\/users\/create/)
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'users',
      where: { email: { equals: email } },
    })
    expect(docs).toHaveLength(1)
    expect(docs[0]?.role).toBe('editor')
  })
})

test.describe('Users API (CMS-F12-S02-AC04, AC06)', () => {
  test('should reject a role that is not defined', async ({ page }) => {
    await signIn(page)
    const email = emailFor('badrole')

    const response = await page.request.post('/api/users', {
      data: { email, password: newPassword(), role: 'owner' },
    })

    expect(response.status()).toBe(400)
    expect(await countUsers(email)).toBe(0)
  })

  test('should reject a user sent without a role', async ({ page }) => {
    await signIn(page)
    const email = emailFor('missing')

    const response = await page.request.post('/api/users', {
      data: { email, password: newPassword() },
    })

    expect(response.status()).toBe(400)
    expect(await countUsers(email)).toBe(0)
  })

  test('should refuse a request without a session', async ({ request }) => {
    const email = emailFor('anon')

    const response = await request.post('/api/users', {
      data: { email, password: newPassword(), role: 'editor' },
    })

    expect(response.status()).toBe(403)
    expect(await countUsers(email)).toBe(0)
  })
})
