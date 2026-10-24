import { expect, test, type Page } from '@playwright/test'

import { ensureSignInScreen } from './helpers/admin-user'

const FAKE_PASSWORD = 'Secret-Test-123'
const LOGIN_API = '/api/users/login'

let removeTestUser: (() => Promise<void>) | undefined

test.beforeAll(async () => {
  removeTestUser = await ensureSignInScreen()
})

test.afterAll(async () => {
  await removeTestUser?.()
})

test.beforeEach(async ({ page }) => {
  await page.goto('/admin/login')
  // Submitting before the form has hydrated skips the browser-side checks.
  await expect(page.locator('form[data-form-ready="true"]')).toBeVisible()
})

function trackLoginRequests(page: Page) {
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes(LOGIN_API)) requests.push(request.url())
  })
  return requests
}

const submit = (page: Page) => page.getByRole('button', { name: 'Login' }).click()

test.describe('CMS-F01-S02-AC01: empty email', () => {
  test('should show an email error and not attempt sign-in when the email is empty', async ({
    page,
  }) => {
    const loginRequests = trackLoginRequests(page)
    await page.getByLabel('Password').fill(FAKE_PASSWORD)
    await submit(page)
    await expect(page.getByText('Please enter a valid email address.')).toBeVisible()
    expect(loginRequests).toHaveLength(0)
  })

  test('should show an email error when the email contains only spaces', async ({ page }) => {
    const loginRequests = trackLoginRequests(page)
    await page.getByLabel('Email').fill('   ')
    await page.getByLabel('Password').fill(FAKE_PASSWORD)
    await submit(page)
    await expect(page).toHaveURL(/\/admin\/login/)
    expect(loginRequests).toHaveLength(0)
  })
})

test.describe('CMS-F01-S02-AC02: invalid email format', () => {
  for (const email of ['user@', 'user', '@example.com']) {
    test(`should show an email format error when the email is "${email}"`, async ({ page }) => {
      const loginRequests = trackLoginRequests(page)
      await page.getByLabel('Email').fill(email)
      await page.getByLabel('Password').fill(FAKE_PASSWORD)
      await submit(page)
      await expect(page.getByText('Please enter a valid email address.')).toBeVisible()
      expect(loginRequests).toHaveLength(0)
    })
  }
})

test.describe('CMS-F01-S02-AC03: empty password', () => {
  test('should show a password error when the password is empty', async ({ page }) => {
    const loginRequests = trackLoginRequests(page)
    await page.getByLabel('Email').fill('user@example.com')
    await submit(page)
    await expect(page.getByText('This field is required.')).toHaveCount(1)
    expect(loginRequests).toHaveLength(0)
  })

  test('should show an error for each field when the form is empty', async ({ page }) => {
    await submit(page)
    await expect(page.getByText('Please enter a valid email address.')).toBeVisible()
    await expect(page.getByText('This field is required.')).toHaveCount(1)
  })
})

test.describe('CMS-F01-S02-AC04: checked in the browser', () => {
  test('should stay on the Sign In screen without any login request when fields are invalid', async ({
    page,
  }) => {
    const loginRequests = trackLoginRequests(page)
    await page.getByLabel('Email').fill('user@')
    await submit(page)
    await expect(page.getByText('Please enter a valid email address.')).toBeVisible()
    await expect(page).toHaveURL(/\/admin\/login/)
    expect(loginRequests).toHaveLength(0)
  })
})

test.describe('CMS-F01-S02-AC05: checked again on the server', () => {
  const cases: { name: string; data: Record<string, unknown>; field: 'email' | 'password' }[] = [
    { name: 'the email is empty', data: { email: '', password: FAKE_PASSWORD }, field: 'email' },
    {
      name: 'the email format is invalid',
      data: { email: 'user@', password: FAKE_PASSWORD },
      field: 'email',
    },
    {
      name: 'the password is empty',
      data: { email: 'user@example.com', password: '' },
      field: 'password',
    },
  ]

  for (const { name, data, field } of cases) {
    test(`should reject the request with a ${field} error when ${name}`, async ({ request }) => {
      const response = await request.post(LOGIN_API, { data })
      expect(response.status()).toBe(400)
      const body = await response.json()
      expect(JSON.stringify(body)).toContain(`"path":"${field}"`)
      expect(response.headers()['set-cookie']).toBeUndefined()
    })
  }
})
