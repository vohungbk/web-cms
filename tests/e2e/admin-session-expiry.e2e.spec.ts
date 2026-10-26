import { expect, test, type APIRequestContext } from '@playwright/test'
import { getPayload, jwtSign, type Payload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const USERS_API = '/api/users'
const REJECTED_STATUSES = [401, 403]
const COOKIE_NAME = 'payload-token'
// Written out here on purpose: the tests must not follow the constant they check.
const TWO_HOURS = 2 * 60 * 60

type Claims = { id: number | string; collection: string; sid: string; iat: number; exp: number }

let payload: Payload
let admin: TestAdmin
// One real session, made once: its id lets the tests mint tokens for the same session.
let claims: Claims

const decodeClaims = (token: string): Claims =>
  JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString())

// A token for the real session that ends `seconds` from now. A negative value is already over.
// These forged tokens test how Payload refuses an expired token; the 2 hours are proved by the
// tests that read what a real sign-in issues.
async function tokenEndingIn(seconds: number) {
  const { token } = await jwtSign({
    fieldsToSign: {
      id: claims.id,
      collection: claims.collection,
      email: admin.email,
      sid: claims.sid,
    },
    secret: payload.secret,
    tokenExpiration: seconds,
  })
  return token
}

// The signed-in user for a request: the cookie of the request itself, or a token given here.
async function me(request: APIRequestContext, token?: string) {
  const headers = token ? { cookie: `${COOKIE_NAME}=${token}` } : undefined
  return (await (await request.get(`${USERS_API}/me`, { headers })).json()).user
}

function expectEndsInTwoHours(when: string | number | Date) {
  const secondsLeft = (new Date(when).getTime() - Date.now()) / 1000
  expect(secondsLeft).toBeGreaterThan(TWO_HOURS - 60)
  expect(secondsLeft).toBeLessThanOrEqual(TWO_HOURS)
}

test.beforeAll(async () => {
  payload = await getPayload({ config })
  admin = await createTestAdmin()
  const { token } = await payload.login({
    collection: 'users',
    data: { email: admin.email, password: admin.password },
  })
  claims = decodeClaims(token as string)
})

test.afterAll(async () => {
  await admin.remove()
})

test.describe('CMS-F01-S09-AC02: a session ends after 2 hours', () => {
  test('should issue a token and a cookie that last 2 hours from sign-in', async ({ request }) => {
    const response = await request.post(`${USERS_API}/login`, {
      data: { email: admin.email, password: admin.password },
    })
    expect(response.ok()).toBe(true)
    const { token, exp } = await response.json()
    const issued = decodeClaims(token)
    expect(issued.exp - issued.iat).toBe(TWO_HOURS)
    expect(exp).toBe(issued.exp)

    const cookie = response
      .headersArray()
      .filter((header) => header.name.toLowerCase() === 'set-cookie')
      .map((header) => header.value)
      .find((value) => value.startsWith(`${COOKIE_NAME}=`))
    const expires = /Expires=([^;]+)/i.exec(cookie ?? '')?.[1]
    expect(expires, 'the cookie has an expiry').toBeTruthy()
    expectEndsInTwoHours(expires as string)
  })

  test('should store a session record that ends about 2 hours after sign-in', async () => {
    const user = await payload.findByID({
      collection: 'users',
      id: admin.id,
      depth: 0,
      showHiddenFields: true,
    })
    const session = user.sessions?.find((candidate) => candidate.id === claims.sid)
    expect(session, 'the session of the sign-in').toBeTruthy()
    expectEndsInTwoHours(session!.expiresAt)
  })

  test('should accept a token that has time left and refuse one that is just over', async ({
    request,
  }) => {
    const [justInside, justOver] = await Promise.all([tokenEndingIn(30), tokenEndingIn(-1)])

    expect(await me(request, justInside)).not.toBeNull()
    expect(await me(request, justOver)).toBeNull()
  })
})

test.describe('CMS-F01-S09-AC01: an expired session is ended on the next action', () => {
  test('should treat the visitor as signed out and reject a read and a write', async ({
    request,
  }) => {
    const expired = await tokenEndingIn(-60)
    const headers = { cookie: `${COOKIE_NAME}=${expired}` }

    expect(await me(request, expired)).toBeNull()
    const [read, write] = await Promise.all([
      request.get(USERS_API, { headers }),
      request.patch(`${USERS_API}/${admin.id}`, {
        headers,
        data: { email: 'rejected-write@example.test' },
      }),
    ])
    expect(REJECTED_STATUSES).toContain(read.status())
    expect(REJECTED_STATUSES).toContain(write.status())
    expect((await payload.findByID({ collection: 'users', id: admin.id })).email).toBe(admin.email)
  })
})

test.describe('CMS-F01-S09-AC03: expiry while editing', () => {
  test('should send the administrator to Sign In when the session expires while editing', async ({
    page,
  }) => {
    const editPath = `/admin/collections/users/${admin.id}`
    // The browser clock is moved forward, so the 2-hour session is real and nobody waits for it.
    await page.clock.install()
    const login = await page.request.post(`${USERS_API}/login`, {
      data: { email: admin.email, password: admin.password },
    })
    expect(login.ok()).toBe(true)

    await page.goto(editPath)
    await expect(page.getByLabel('Email')).toBeVisible()
    await page.getByLabel('Email').fill('edited-while-editing@example.test')

    // Typing near the end would renew the session, so the administrator stops here and the
    // session runs out: 2 hours and a few seconds later.
    await page.clock.fastForward(TWO_HOURS * 1000 + 5_000)

    await page.waitForURL(/\/admin\/login/)
    expect(new URL(page.url()).searchParams.get('redirect')).toBe(editPath)
    await expect(page.getByLabel('Password')).toBeVisible()
    expect(await me(page.request)).toBeNull()

    // Signing in again returns to this page through the redirect parameter; the S03 specs cover it.
    // The browser clock is 2 hours ahead here, so a new session would look expired at once.
  })
})

// AC04 is not met: when the session ends, Payload logs out and moves to the Sign In screen, so the
// edits made in the form are lost. Meeting it needs a design decision (a sign-in dialog over the
// form, or restoring the edits after sign-in). See the pull request for #9.
// Expected once built: the session ends, a sign-in prompt appears, and the typed value stays.
test.fixme('CMS-F01-S09-AC04: unsaved edits stay in the form until the administrator signs in again', () => {})
