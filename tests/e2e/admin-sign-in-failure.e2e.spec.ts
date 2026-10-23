import { expect, test, type Page } from '@playwright/test'

import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const LOGIN_API = '/api/users/login'
const WRONG_PASSWORD = 'Wrong-Password-123'
const UNKNOWN_EMAIL = 'nobody@example.test'
// Payload's generic message. The spec leaves the copy open, so only this constant knows it.
const FAILURE_MESSAGE = 'The email or password provided is incorrect.'

// Payload locks an account after a few failed attempts (default 5). Attempts with an unknown
// email do not count. Each group below stays under that limit with its own admin.
function useTestAdmin() {
  let admin: TestAdmin
  test.beforeAll(async () => {
    admin = await createTestAdmin()
  })
  test.afterAll(async () => {
    await admin?.remove()
  })
  return () => admin
}

const loginButton = (page: Page) => page.getByRole('button', { name: 'Login' })
const isLogin = (response: { url: () => string }) => response.url().includes(LOGIN_API)

async function openSignIn(page: Page) {
  await page.goto('/admin/login')
}

async function submit(page: Page, email: string, password: string) {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  const response = page.waitForResponse(isLogin)
  await loginButton(page).click()
  return response
}

async function signInExpectingFailure(page: Page, email: string, password: string) {
  const response = await submit(page, email, password)
  expect(response.status()).toBe(401)
  await expect(page.getByText(FAILURE_MESSAGE)).toBeVisible()
}

// 4 failed attempts with the real email in total, below the lockout limit.
test.describe('admin sign-in failure', () => {
  const getAdmin = useTestAdmin()

  test.describe('CMS-F01-S04-AC01: failure message and stay on Sign In', () => {
    test('should show a failure message and stay on Sign In when the password is wrong', async ({
      page,
    }) => {
      await openSignIn(page)
      await signInExpectingFailure(page, getAdmin().email, WRONG_PASSWORD)
      await expect(page).toHaveURL(/\/admin\/login/)
      await expect(page.getByLabel('Email')).toHaveValue(getAdmin().email)
    })

    test('should show a failure message and stay on Sign In when the email is unknown', async ({
      page,
    }) => {
      await openSignIn(page)
      await signInExpectingFailure(page, UNKNOWN_EMAIL, getAdmin().password)
      await expect(page).toHaveURL(/\/admin\/login/)
    })
  })

  test.describe('CMS-F01-S04-AC02: message does not reveal what was wrong', () => {
    test('should return the same status and body for a wrong password and an unknown email', async ({
      request,
    }) => {
      const [wrongPassword, unknownEmail] = await Promise.all([
        request.post(LOGIN_API, { data: { email: getAdmin().email, password: WRONG_PASSWORD } }),
        request.post(LOGIN_API, { data: { email: UNKNOWN_EMAIL, password: getAdmin().password } }),
      ])
      expect(wrongPassword.status()).toBe(401)
      expect(unknownEmail.status()).toBe(401)
      expect(await unknownEmail.json()).toEqual(await wrongPassword.json())
    })
  })

  test.describe('CMS-F01-S04-AC03: Error state', () => {
    test('should show the error message and enable the Login button after a failed attempt', async ({
      page,
    }) => {
      await openSignIn(page)
      await signInExpectingFailure(page, getAdmin().email, WRONG_PASSWORD)
      await expect(loginButton(page)).toBeEnabled()
    })
  })

  test.describe('CMS-F01-S04-AC05: no session after a failed attempt', () => {
    test('should keep the visitor signed out after a failed attempt', async ({ page, context }) => {
      await openSignIn(page)
      await signInExpectingFailure(page, getAdmin().email, WRONG_PASSWORD)

      const cookies = await context.cookies()
      expect(cookies.map((cookie) => cookie.name)).not.toContain('payload-token')

      const me = await page.request.get('/api/users/me')
      expect((await me.json()).user).toBeNull()

      await page.goto('/admin')
      await expect(page).toHaveURL(/\/admin\/login/)
    })
  })
})

// 2 failed attempts with the real email, then a correct one.
test.describe('CMS-F01-S04-AC04: correct and resubmit', () => {
  const getAdmin = useTestAdmin()

  test('should reach the dashboard after correcting the password and resubmitting', async ({
    page,
  }) => {
    await openSignIn(page)
    await signInExpectingFailure(page, getAdmin().email, WRONG_PASSWORD)

    const response = await submit(page, getAdmin().email, getAdmin().password)
    expect(response.status()).toBe(200)
    await expect(page.locator('.dashboard')).toBeVisible()
  })

  test('should show the failure message again when the second attempt is also wrong', async ({
    page,
  }) => {
    await openSignIn(page)
    await signInExpectingFailure(page, getAdmin().email, WRONG_PASSWORD)

    const second = await submit(page, getAdmin().email, 'Another-Wrong-456')
    expect(second.status()).toBe(401)
    // The first message is still on screen, so a second one means a new failure was shown.
    await expect(page.getByText(FAILURE_MESSAGE)).toHaveCount(2)
    await expect(page).toHaveURL(/\/admin\/login/)
  })
})
