import { randomBytes } from 'node:crypto'

import { expect, test, type Page } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const USERS_API = '/api/users'
const FAKE_PASSWORD = 'First-Admin-Fake-123'

test.describe.configure({ timeout: 90_000 })

let payload: Payload
const admins: TestAdmin[] = []

// Administrators are made inside the tests, not up front: the first-user screen only shows
// while there is no administrator at all.
async function newAdmin() {
  const admin = await createTestAdmin()
  admins.push(admin)
  return admin
}

const freshPassword = () => `New-${randomBytes(8).toString('hex')}`

// A reset token without an email, so nothing waits for the 15-second limit between requests.
const resetTokenFor = (admin: TestAdmin) =>
  payload.forgotPassword({
    collection: 'users',
    data: { email: admin.email },
    disableEmail: true,
  })

async function userCount() {
  return (await payload.count({ collection: 'users' })).totalDocs
}

async function openForgotScreen(page: Page) {
  await page.goto('/admin/login')
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await expect(page).toHaveURL(/\/admin\/forgot/)
}

async function requestResetByForm(page: Page, email: string) {
  await openForgotScreen(page)
  await formReady(page)
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Submit' }).click()
  const confirmation = page.getByRole('heading', { name: 'Email Sent' })
  await expect(confirmation).toBeVisible()
  return (await page.locator('main, body').first().innerText()).replace(/\s+/g, ' ')
}

// Typing before the form has hydrated loses the input or skips the browser-side handling.
// The first visit to a screen compiles it in dev mode, which can take a while.
const formReady = (page: Page) =>
  expect(page.locator('form[data-form-ready="true"]')).toBeVisible({ timeout: 30_000 })

async function setNewPasswordOnResetScreen(page: Page, token: string, password: string) {
  await page.goto(`/admin/reset/${token}`)
  await formReady(page)
  await page.getByLabel('New Password').fill(password)
  await page.getByLabel('Confirm Password').fill(password)
  await page.getByRole('button', { name: /reset password|submit/i }).click()
}

// After a reset Payload signs the administrator in and opens the dashboard with a message.
async function expectSignedInAfterReset(page: Page) {
  await expect(page.getByText('Password reset successfully.')).toBeVisible({ timeout: 15_000 })
  await expect(page).toHaveURL((url) => url.pathname === '/admin')
}

const signIn = (page: Page, email: string, password: string) =>
  page.request.post(`${USERS_API}/login`, { data: { email, password } })

test.beforeAll(async () => {
  payload = await getPayload({ config })
})

test.afterAll(async () => {
  await Promise.all(admins.map((admin) => admin.remove()))
})

test.describe('CMS-F01-S12-AC02: the first administrator is created at first launch', () => {
  // These tests need a database with no administrator, so they stop when there is one.
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(async () => {
    test.skip((await userCount()) > 0, 'the first-user screen only shows when there is no user')
  })

  test('should send a visitor to the first-user screen when there is no administrator', async ({
    page,
  }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin\/create-first-user/)
    await expect(page.getByLabel('Email')).toBeVisible()
  })

  test('should sign the first administrator in after creating the account', async ({ page }) => {
    const email = `e2e-first-${randomBytes(4).toString('hex')}@example.test`
    await page.goto('/admin/create-first-user')
    await formReady(page)
    await page.getByLabel('Email').fill(email)
    await page.locator('input[name="password"]').fill(FAKE_PASSWORD)
    await page.locator('input[name="confirm-password"]').fill(FAKE_PASSWORD)
    await page.getByRole('button', { name: 'Create' }).click()

    try {
      await expect(page.getByRole('button', { name: /open menu/i })).toBeVisible()
      expect(await userCount()).toBe(1)
    } finally {
      await payload.delete({ collection: 'users', where: { email: { equals: email } } })
    }
  })
})

test.describe('CMS-F01-S12-AC02: the first-user screen is closed once an administrator exists', () => {
  test('should not offer the first-user screen when an administrator exists', async ({ page }) => {
    await newAdmin()

    await page.goto('/admin/create-first-user')
    await expect(page).not.toHaveURL(/create-first-user/)
  })
})

test.describe('CMS-F01-S12-AC01: a Forgot password link sends a reset link by email', () => {
  test('should show a Forgot password link that opens the reset request screen', async ({
    page,
  }) => {
    await openForgotScreen(page)
    await expect(page.getByLabel('Email')).toBeVisible()
  })

  test('should answer the same way for a known and an unknown email', async ({ page, browser }) => {
    const admin = await newAdmin()
    const known = await requestResetByForm(page, admin.email)

    const other = await (await browser.newContext()).newPage()
    const unknown = await requestResetByForm(other, 'nobody@example.test')
    await other.context().close()

    expect(unknown).toBe(known)
    const stored = await payload.findByID({
      collection: 'users',
      id: admin.id,
      depth: 0,
      showHiddenFields: true,
    })
    expect(stored.resetPasswordToken, 'the known account got a reset token').toBeTruthy()
  })

  test('should send one email with a reset link to the administrator', async () => {
    const admin = await newAdmin()
    const sent: { to?: unknown; subject?: string; html?: string }[] = []
    const original = payload.email.sendEmail
    payload.email.sendEmail = async (message) => {
      sent.push(message as (typeof sent)[number])
    }

    try {
      const token = await payload.forgotPassword({
        collection: 'users',
        data: { email: admin.email },
      })

      expect(sent).toHaveLength(1)
      expect(sent[0].to).toBe(admin.email)
      expect(sent[0].subject).toMatch(/reset your password/i)
      // The link is a full address when SERVER_URL is set, and the path alone when it is not.
      expect(sent[0].html).toContain(`${payload.config.serverURL}/admin/reset/${token}`)
    } finally {
      payload.email.sendEmail = original
    }
  })

  test('should not send a second email within 15 seconds', async () => {
    const admin = await newAdmin()
    let emails = 0
    const original = payload.email.sendEmail
    payload.email.sendEmail = async () => {
      emails += 1
    }

    try {
      await payload.forgotPassword({ collection: 'users', data: { email: admin.email } })
      await payload.forgotPassword({ collection: 'users', data: { email: admin.email } })
      expect(emails).toBe(1)
    } finally {
      payload.email.sendEmail = original
    }
  })

  test('should not create a reset token for an unknown email', async () => {
    const before = await payload.count({
      collection: 'users',
      where: { resetPasswordToken: { exists: true } },
    })

    await payload.forgotPassword({ collection: 'users', data: { email: 'nobody@example.test' } })

    const after = await payload.count({
      collection: 'users',
      where: { resetPasswordToken: { exists: true } },
    })
    expect(after.totalDocs).toBe(before.totalDocs)
  })
})

test.describe('CMS-F01-S12-AC03: the reset link gives access back', () => {
  test('should sign the administrator in after a new password is set from the reset link', async ({
    page,
  }) => {
    const admin = await newAdmin()
    const token = await resetTokenFor(admin)

    await setNewPasswordOnResetScreen(page, token, freshPassword())

    await expectSignedInAfterReset(page)
    expect((await (await page.request.get(`${USERS_API}/me`)).json()).user.email).toBe(admin.email)
  })
})

test.describe('CMS-F01-S12-AC04: the new password works', () => {
  test('should accept the new password and refuse the old one', async ({ page }) => {
    const admin = await newAdmin()
    const token = await resetTokenFor(admin)
    const newPassword = freshPassword()
    await setNewPasswordOnResetScreen(page, token, newPassword)
    await expectSignedInAfterReset(page)
    await page.context().clearCookies()

    expect((await signIn(page, admin.email, admin.password)).status()).toBe(401)
    expect((await signIn(page, admin.email, newPassword)).ok()).toBe(true)
  })

  test('should refuse a reset link that was already used', async ({ page }) => {
    const admin = await newAdmin()
    const token = await resetTokenFor(admin)
    const first = freshPassword()
    expect(
      (
        await page.request.post(`${USERS_API}/reset-password`, { data: { token, password: first } })
      ).ok(),
    ).toBe(true)

    const second = await page.request.post(`${USERS_API}/reset-password`, {
      data: { token, password: freshPassword() },
    })
    expect(second.ok()).toBe(false)
    expect((await signIn(page, admin.email, first)).ok()).toBe(true)
  })

  test('should refuse an expired reset link and keep the old password', async ({ page }) => {
    const admin = await newAdmin()
    const token = await resetTokenFor(admin)
    await payload.update({
      collection: 'users',
      id: admin.id,
      data: { resetPasswordExpiration: new Date(Date.now() - 1000).toISOString() },
    })

    const response = await page.request.post(`${USERS_API}/reset-password`, {
      data: { token, password: freshPassword() },
    })
    expect(response.ok()).toBe(false)
    expect((await signIn(page, admin.email, admin.password)).ok()).toBe(true)
  })
})
