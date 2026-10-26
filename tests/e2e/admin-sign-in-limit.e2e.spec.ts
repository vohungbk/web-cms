import { expect, test, type APIRequestContext } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const LOGIN_API = '/api/users/login'
const WRONG_PASSWORD = 'Wrong-Password-123'
// The wording of Payload's two answers. Update these if a Payload upgrade changes the copy.
const LOCK_MESSAGE = /locked due to having too many failed login attempts/i
const INCORRECT_MESSAGE = /email or password provided is incorrect/i
// Written out here on purpose: the tests must not follow the constants they check.
const LIMIT = 5
const TEN_MINUTES_IN_SECONDS = 10 * 60

let payload: Payload
const admins: TestAdmin[] = []

// A throwaway administrator for one test: a lock changes the account, so nothing is shared.
async function newAdmin() {
  const admin = await createTestAdmin()
  admins.push(admin)
  return admin
}

const signIn = (request: APIRequestContext, email: string, password: string) =>
  request.post(LOGIN_API, { data: { email, password } })

async function failTimes(request: APIRequestContext, admin: TestAdmin, times: number) {
  for (let attempt = 0; attempt < times; attempt++) {
    expect((await signIn(request, admin.email, WRONG_PASSWORD)).status()).toBe(401)
  }
}

// The counters Payload keeps on the account. They are hidden from the API.
async function counters(admin: TestAdmin) {
  const user = await payload.findByID({
    collection: 'users',
    id: admin.id,
    depth: 0,
    showHiddenFields: true,
  })
  return { attempts: user.loginAttempts ?? 0, lockUntil: user.lockUntil ?? null }
}

// Moves the end of the lock into the past, so nobody waits 10 minutes.
const expireLock = (admin: TestAdmin) =>
  payload.update({
    collection: 'users',
    id: admin.id,
    data: { lockUntil: new Date(Date.now() - 1000).toISOString() },
  })

const errorText = async (response: Awaited<ReturnType<typeof signIn>>) =>
  JSON.stringify((await response.json()).errors)

test.beforeAll(async () => {
  payload = await getPayload({ config })
})

test.afterAll(async () => {
  await Promise.all(admins.map((admin) => admin.remove()))
})

test.describe('CMS-F01-S10-AC04: a failed attempt counts toward the limit', () => {
  test('should count each failed attempt and reset the count after a successful sign-in', async ({
    request,
  }) => {
    const admin = await newAdmin()
    for (let expected = 1; expected <= 3; expected++) {
      await failTimes(request, admin, 1)
      expect((await counters(admin)).attempts).toBe(expected)
    }

    expect((await signIn(request, admin.email, admin.password)).ok()).toBe(true)
    expect((await counters(admin)).attempts).toBe(0)
  })

  test('should not lock any account when the email is unknown', async ({ request }) => {
    const admin = await newAdmin()
    for (let attempt = 0; attempt < LIMIT + 1; attempt++) {
      const response = await signIn(request, 'nobody@example.test', WRONG_PASSWORD)
      expect(await errorText(response)).toMatch(INCORRECT_MESSAGE)
    }
    expect((await signIn(request, admin.email, admin.password)).ok()).toBe(true)
  })
})

test.describe('CMS-F01-S10-AC02: valid credentials work while the limit is not reached', () => {
  test('should sign in on the 5th attempt when the 4 before it failed', async ({ request }) => {
    const admin = await newAdmin()
    await failTimes(request, admin, LIMIT - 1)

    expect((await signIn(request, admin.email, admin.password)).ok()).toBe(true)
  })
})

test.describe('CMS-F01-S10-AC03: 5 failed sign-ins, then a lock of 10 minutes', () => {
  test('should lock only after the 5th failed attempt', async ({ request }) => {
    const admin = await newAdmin()

    for (let attempt = 1; attempt <= LIMIT; attempt++) {
      const response = await signIn(request, admin.email, WRONG_PASSWORD)
      expect(response.status()).toBe(401)
      // Up to and including the 5th, the answer is the plain "incorrect" one.
      expect(await errorText(response)).toMatch(INCORRECT_MESSAGE)
      expect((await counters(admin)).lockUntil === null, `after attempt ${attempt}`).toBe(
        attempt < LIMIT,
      )
    }
  })

  test('should let the administrator in again and count from 1 once the lock has ended', async ({
    request,
  }) => {
    const admin = await newAdmin()
    await failTimes(request, admin, LIMIT)
    await expireLock(admin)

    await failTimes(request, admin, 1)
    expect(await counters(admin)).toEqual({ attempts: 1, lockUntil: null })
    expect((await signIn(request, admin.email, admin.password)).ok()).toBe(true)
  })
})

test.describe('CMS-F01-S10-AC01 and AC03: a locked account', () => {
  // Locked once for the three tests below. They only read the state: a blocked attempt does not
  // change the counters.
  let locked: TestAdmin

  test.beforeAll(async ({ playwright, baseURL }) => {
    locked = await newAdmin()
    const request = await playwright.request.newContext({ baseURL })
    try {
      await failTimes(request, locked, LIMIT)
    } finally {
      await request.dispose()
    }
  })

  test('should block the next attempt even with the right password and start no session', async ({
    request,
  }) => {
    const response = await signIn(request, locked.email, locked.password)
    expect(response.status()).toBe(401)
    expect(await errorText(response)).toMatch(LOCK_MESSAGE)
    expect(response.headers()['set-cookie'] ?? '').not.toContain('payload-token')
    expect((await (await request.get('/api/users/me')).json()).user).toBeNull()
  })

  test('should keep the lock for about 10 minutes', async () => {
    const { lockUntil } = await counters(locked)
    expect(lockUntil).not.toBeNull()
    const secondsLeft = (new Date(lockUntil as string).getTime() - Date.now()) / 1000
    expect(secondsLeft).toBeGreaterThan(TEN_MINUTES_IN_SECONDS - 120)
    expect(secondsLeft).toBeLessThanOrEqual(TEN_MINUTES_IN_SECONDS)
  })

  test('should show the lock message on the Sign In screen', async ({ page }) => {
    await page.goto('/admin/login')
    await page.getByLabel('Email').fill(locked.email)
    await page.getByLabel('Password').fill(locked.password)
    await page.getByRole('button', { name: 'Login' }).click()

    await expect(page.getByText(LOCK_MESSAGE)).toBeVisible()
    await expect(page).toHaveURL(/\/admin\/login/)
  })
})
