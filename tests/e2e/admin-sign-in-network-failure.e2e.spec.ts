import { expect, test, type Page } from '@playwright/test'

import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const LOGIN_API = '**/api/users/login'
const PROBE = '**/__network-probe'

let admin: TestAdmin
let browserMessage: Promise<string> | undefined

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  await admin.remove()
})

test.beforeEach(async ({ page }) => {
  await page.goto('/admin/login')
  // Submitting before the form has hydrated skips the browser-side handling.
  await expect(page.locator('form[data-form-ready="true"]')).toBeVisible()
})

const loginButton = (page: Page) => page.getByRole('button', { name: 'Login' })

async function submit(page: Page) {
  await page.getByLabel('Email').fill(admin.email)
  await page.getByLabel('Password').fill(admin.password)
  await loginButton(page).click()
}

// The sign-in form shows the message of the error the browser throws. It differs between
// browsers ("Failed to fetch", "Load failed", ...), so the first test asks this browser for it
// and the rest reuse the answer.
function networkErrorMessage(page: Page) {
  browserMessage ??= (async () => {
    await page.route(PROBE, (route) => route.abort('failed'))
    const message = await page.evaluate(() =>
      fetch('/__network-probe').then(
        () => '',
        (error: Error) => error.message,
      ),
    )
    await page.unroute(PROBE)
    expect(message, 'the browser reports the failed request').not.toBe('')
    return message
  })()
  return browserMessage
}

// Toasts only, and exactly one. In dev mode the Next.js error overlay repeats the same text, so a
// plain text search would find two elements.
async function expectNetworkErrorToast(page: Page) {
  const message = await networkErrorMessage(page)
  const toast = page.getByRole('region', { name: /notifications/i }).getByText(message, {
    exact: true,
  })
  await expect(toast).toHaveCount(1)
  await expect(toast).toBeVisible()
}

// Cuts the sign-in request for the whole test and sends the form once.
async function failSignIn(page: Page, reason: 'failed' | 'connectionrefused' = 'failed') {
  await page.route(LOGIN_API, (route) => route.abort(reason))
  await submit(page)
  await expectNetworkErrorToast(page)
}

test.describe('CMS-F01-S11-AC01: an error is shown when the request cannot complete', () => {
  for (const reason of ['failed', 'connectionrefused'] as const) {
    test(`should show an error when the sign-in request ends with "${reason}"`, async ({
      page,
    }) => {
      await failSignIn(page, reason)
    })
  }

  test('should show an error when the browser is offline', async ({ page, context }) => {
    await context.setOffline(true)
    await submit(page)
    await expectNetworkErrorToast(page)
  })
})

test.describe('CMS-F01-S11-AC02: a retry makes a new sign-in attempt', () => {
  test('should send a new request and sign in when the administrator retries', async ({ page }) => {
    let attempts = 0
    // The first request is cut, the second one goes through.
    await page.route(LOGIN_API, (route) => {
      attempts += 1
      return attempts === 1 ? route.abort('failed') : route.continue()
    })
    await submit(page)
    await expectNetworkErrorToast(page)
    expect(attempts).toBe(1)

    await loginButton(page).click()

    await expect(page).toHaveURL((url) => url.pathname === '/admin')
    await expect(page.getByRole('button', { name: /open menu/i })).toBeVisible()
    expect(attempts).toBe(2)
  })

  test('should keep the typed email and password in the form after the failure', async ({
    page,
  }) => {
    await failSignIn(page)

    await expect(page.getByLabel('Email')).toHaveValue(admin.email)
    await expect(page.getByLabel('Password')).toHaveValue(admin.password)
  })
})

test.describe('CMS-F01-S11-AC03: a network failure does not start a session', () => {
  test('should leave the visitor signed out after the failure', async ({ page }) => {
    await failSignIn(page)

    expect((await (await page.request.get('/api/users/me')).json()).user).toBeNull()
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin\/login/)
  })
})

test.describe('CMS-F01-S11-AC04: the Error state is shown', () => {
  test('should show the error, enable the Login button again and stay on Sign In', async ({
    page,
  }) => {
    await failSignIn(page)

    await expect(loginButton(page)).toBeEnabled()
    await expect(page).toHaveURL(/\/admin\/login/)
  })
})
