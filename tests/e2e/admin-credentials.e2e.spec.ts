import { expect, test, type APIRequestContext, type PlaywrightWorkerArgs } from '@playwright/test'
import { getPayload, type Payload } from 'payload'
import type { Pool } from 'pg'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const USERS_API = '/api/users'

let payload: Payload
let admin: TestAdmin
let adminRow: StoredUser
const extraUsers: TestAdmin[] = []

type StoredUser = Record<string, unknown> & { hash: string; salt: string }

// The raw row, as the database holds it. Payload never returns hash or salt.
async function storedRow(id: number | string): Promise<StoredUser> {
  // The Postgres adapter keeps its connection pool here.
  const { pool } = payload.db as unknown as { pool: Pool }
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id])
  expect(rows).toHaveLength(1)
  return rows[0]
}

// No column holds the password, or an easy encoding of it (hex or base64).
function expectNoPlainText(row: StoredUser, password: string) {
  const forms = [
    password,
    Buffer.from(password).toString('hex'),
    Buffer.from(password).toString('base64'),
  ]
  expect(Object.keys(row)).not.toContain('password')
  for (const value of Object.values(row)) {
    for (const form of forms) expect(String(value)).not.toContain(form)
  }
}

// A stored hash and salt that are long, do not repeat the password and hold no plain text.
function expectHashed(row: StoredUser, password: string) {
  expect(row.hash.length).toBeGreaterThanOrEqual(64)
  expect(row.salt.length).toBeGreaterThanOrEqual(32)
  expect(row.hash).not.toBe(password)
  expectNoPlainText(row, password)
}

async function withSession<T>(
  playwright: {
    request: { newContext: (options: { baseURL?: string }) => Promise<APIRequestContext> }
  },
  baseURL: string | undefined,
  who: { email: string; password: string },
  run: (session: APIRequestContext) => Promise<T>,
) {
  const session = await playwright.request.newContext({ baseURL })
  try {
    expect((await signIn(session, who)).ok()).toBe(true)
    return await run(session)
  } finally {
    await session.dispose()
  }
}

const signIn = (request: APIRequestContext, who: { email: string; password: string }) =>
  request.post(`${USERS_API}/login`, { data: { email: who.email, password: who.password } })

test.beforeAll(async () => {
  payload = await getPayload({ config })
  admin = await createTestAdmin()
  adminRow = await storedRow(admin.id)
})

test.afterAll(async () => {
  await Promise.all([...extraUsers, admin].map((user) => user.remove()))
})

test.describe('CMS-F01-S08-AC01: passwords are stored in hashed form', () => {
  test('should store a password only as a salted hash', () => {
    expectHashed(adminRow, admin.password)
  })

  test('should detect a plain-text password in a stored row (control for the checks)', () => {
    const row = { id: 1, hash: 'h'.repeat(70), salt: 's'.repeat(40), note: 'my-secret-pass' }
    expect(() => expectNoPlainText(row, 'my-secret-pass')).toThrow()
    expect(() => expectNoPlainText({ ...row, note: 'other' }, 'my-secret-pass')).not.toThrow()
  })

  test('should give two users with the same password different salts and hashes', async () => {
    const other = await createTestAdmin(admin.password)
    extraUsers.push(other)

    const row = await storedRow(other.id)
    expect(row.salt).not.toBe(adminRow.salt)
    expect(row.hash).not.toBe(adminRow.hash)
  })

  test('should not return the hash, the salt or the password from the users API', async ({
    playwright,
    baseURL,
  }) => {
    await withSession(playwright, baseURL, admin, async (session) => {
      for (const url of [USERS_API, `${USERS_API}/${admin.id}`, `${USERS_API}/me`]) {
        const body = await (await session.get(url)).text()
        expect(body, url).not.toContain(adminRow.hash)
        expect(body, url).not.toContain(adminRow.salt)
        expect(body, url).not.toContain(admin.password)
        expect(body, url).not.toMatch(/"(hash|salt|password)"/)
      }
    })
  })
})

test.describe('CMS-F01-S08-AC03: a created or changed password is saved hashed', () => {
  test('should store a hash when a user is created through the API', async ({
    playwright,
    baseURL,
  }) => {
    const email = `e2e-hash-${Date.now()}@example.test`
    const password = `Created-${Date.now()}-Fake`

    await withSession(playwright, baseURL, admin, async (session) => {
      const created = await session.post(USERS_API, { data: { email, password } })
      expect(created.ok()).toBe(true)
      const { doc } = await created.json()
      extraUsers.push({
        id: doc.id,
        email,
        password,
        remove: async () => {
          await payload.delete({ collection: 'users', id: doc.id })
        },
      })
      expectHashed(await storedRow(doc.id), password)
    })
  })

  test('should replace the hash, keep it hashed and switch to the new password on a change', async ({
    playwright,
    baseURL,
  }) => {
    const user = await createTestAdmin()
    extraUsers.push(user)
    const newPassword = `Changed-${Date.now()}-Fake`
    const before = await storedRow(user.id)

    await withSession(playwright, baseURL, user, async (session) => {
      const changed = await session.patch(`${USERS_API}/${user.id}`, {
        data: { password: newPassword },
      })
      expect(changed.ok()).toBe(true)
    })

    const after = await storedRow(user.id)
    expectHashed(after, newPassword)
    expectNoPlainText(after, user.password)
    expect(after.hash).not.toBe(before.hash)
    expect(after.salt).not.toBe(before.salt)

    // The stored hash is the one that is checked at sign-in.
    const session = await playwright.request.newContext({ baseURL })
    try {
      expect((await signIn(session, user)).status()).toBe(401)
      expect((await signIn(session, { email: user.email, password: newPassword })).ok()).toBe(true)
    } finally {
      await session.dispose()
    }
  })
})
