import { expect, test, type Page } from '@playwright/test'

import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const LOGIN_API = '/api/users/login'
const WRONG_PASSWORD = 'Wrong-Password-123'

let admin: TestAdmin

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  await admin?.remove()
})

async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Login' }).click()
}

const dashboard = (page: Page) => page.locator('.dashboard')

test.describe('CMS-F01-S03-AC01: sign in with valid credentials', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin/login')
  })

  test('should open the dashboard when the credentials are valid', async ({ page }) => {
    await signIn(page, admin.email, admin.password)
    await expect(dashboard(page)).toBeVisible()
    await expect(page).toHaveURL(/\/admin\/?$/)
  })

  const rejected: [string, (a: TestAdmin) => [string, string]][] = [
    ['the password is wrong', (a) => [a.email, WRONG_PASSWORD]],
    ['the email is unknown', (a) => ['nobody@example.test', a.password]],
  ]
  for (const [name, credentials] of rejected) {
    test(`should stay on the Sign In screen when ${name}`, async ({ page }) => {
      await signIn(page, ...credentials(admin))
      await expect(page.getByLabel('Password')).toBeVisible()
      await expect(page).toHaveURL(/\/admin\/login/)
    })
  }
})

test.describe('CMS-F01-S03-AC02: loading state', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin/login')
  })

  test('should disable the Login button while the request is in progress', async ({ page }) => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    await page.route(`**${LOGIN_API}`, async (route) => {
      await gate
      await route.continue()
    })

    await signIn(page, admin.email, admin.password)
    await expect(page.getByRole('button', { name: 'Login' })).toBeDisabled()

    release()
    await expect(dashboard(page)).toBeVisible()
  })

  test('should leave the loading state when the request fails', async ({ page }) => {
    await page.route(`**${LOGIN_API}`, (route) => route.abort())

    await signIn(page, admin.email, admin.password)
    await expect(page.getByRole('button', { name: 'Login' })).toBeEnabled()
    await expect(page).toHaveURL(/\/admin\/login/)
  })
})

test.describe('CMS-F01-S03-AC03: sign in from the CMS URL while signed out', () => {
  test('should redirect to the Sign In screen when a signed-out visitor opens the admin URL', async ({
    page,
  }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin\/login/)
    await expect(page.getByLabel('Email')).toBeVisible()
  })

  test('should reach the dashboard after valid credentials from the redirected screen', async ({
    page,
  }) => {
    await page.goto('/admin')
    await signIn(page, admin.email, admin.password)
    await expect(dashboard(page)).toBeVisible()
  })

  test('should return to the requested screen after sign-in', async ({ page }) => {
    await page.goto('/admin/collections/users')
    await expect(page).toHaveURL(/\/admin\/login\?redirect=/)
    await signIn(page, admin.email, admin.password)
    await expect(page).toHaveURL(/\/admin\/collections\/users/)
  })
})

test.describe('CMS-F01-S03-AC04: protected screens', () => {
  test('should open a protected screen after sign-in', async ({ page }) => {
    await page.goto('/admin/login')
    await signIn(page, admin.email, admin.password)
    await expect(dashboard(page)).toBeVisible()

    await page.goto('/admin/collections/users')
    await expect(page).toHaveURL(/\/admin\/collections\/users/)

    await page.goto('/admin/account')
    await expect(page).toHaveURL(/\/admin\/account/)

    const me = await page.request.get('/api/users/me')
    expect((await me.json()).user.email).toBe(admin.email)
  })

  test('should redirect a signed-out visitor from a protected screen to Sign In', async ({
    page,
  }) => {
    await page.goto('/admin/account')
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('should report no user for the session API without a session', async ({ request }) => {
    const response = await request.get('/api/users/me')
    expect((await response.json()).user).toBeNull()
  })
})
