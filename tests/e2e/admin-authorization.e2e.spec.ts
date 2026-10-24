import {
  expect,
  test,
  type APIRequestContext,
  type APIResponse,
  type PlaywrightWorkerArgs,
} from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

// "Publish" has no target yet: the users collection has no drafts or versions. When a content
// collection with drafts is added, add the publish case here.

const USERS_API = '/api/users'
const GRAPHQL_API = '/api/graphql'
const REJECTED_EMAIL = 'rejected-write@example.test'
const REJECTED_STATUSES = [401, 403]
const FAKE_PASSWORD = 'Fake-Password-123'
const NOT_ALLOWED = /not allowed|forbidden|unauthori[sz]ed/i

let payload: Payload
let admin: TestAdmin

const countWithEmail = async (email: string) =>
  (await payload.count({ collection: 'users', where: { email: { equals: email } } })).totalDocs

function expectRejected(response: APIResponse) {
  expect(REJECTED_STATUSES).toContain(response.status())
}

async function graphql(request: APIRequestContext, query: string) {
  return (await request.post(GRAPHQL_API, { data: { query } })).json()
}

// A browser-less session that is signed in as the given administrator.
async function signedInSession(
  playwright: PlaywrightWorkerArgs['playwright'],
  baseURL: string | undefined,
  who: TestAdmin,
) {
  const session = await playwright.request.newContext({ baseURL })
  const login = await session.post(`${USERS_API}/login`, {
    data: { email: who.email, password: who.password },
  })
  expect(login.ok()).toBe(true)
  return session
}

const currentUser = async (request: APIRequestContext) =>
  (await (await request.get(`${USERS_API}/me`)).json()).user

test.beforeAll(async () => {
  payload = await getPayload({ config })
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  // Safety net: if a write was ever accepted by mistake, do not leave the user behind.
  await payload.delete({ collection: 'users', where: { email: { equals: REJECTED_EMAIL } } })
  await admin.remove()
})

test.describe('CMS-F01-S07-AC01: create or update without a session is rejected', () => {
  test('should reject creating a user without a session', async ({ request }) => {
    const response = await request.post(USERS_API, {
      data: { email: REJECTED_EMAIL, password: FAKE_PASSWORD },
    })
    expectRejected(response)
    expect(await countWithEmail(REJECTED_EMAIL)).toBe(0)
  })

  test('should reject updating a user without a session', async ({ request }) => {
    const response = await request.patch(`${USERS_API}/${admin.id}`, {
      data: { email: REJECTED_EMAIL },
    })
    expectRejected(response)
  })

  test('should reject creating a user through GraphQL without a session', async ({ request }) => {
    const body = await graphql(
      request,
      `mutation { createUser(data: { email: "${REJECTED_EMAIL}", password: "${FAKE_PASSWORD}" }) { id } }`,
    )
    expect(JSON.stringify(body.errors)).toMatch(NOT_ALLOWED)
    expect(await countWithEmail(REJECTED_EMAIL)).toBe(0)
  })

  test('should reject registering a first user when users already exist', async ({ request }) => {
    const response = await request.post(`${USERS_API}/first-register`, {
      data: { email: REJECTED_EMAIL, password: FAKE_PASSWORD },
    })
    expectRejected(response)
    expect(await countWithEmail(REJECTED_EMAIL)).toBe(0)
  })
})

test.describe('CMS-F01-S07-AC02: delete without a session is rejected', () => {
  test('should reject deleting a user without a session', async ({ request }) => {
    expectRejected(await request.delete(`${USERS_API}/${admin.id}`))
    expect(await countWithEmail(admin.email)).toBe(1)
  })

  test('should reject deleting users in bulk without a session', async ({ request }) => {
    const response = await request.delete(
      `${USERS_API}?where[email][equals]=${encodeURIComponent(admin.email)}`,
    )
    expectRejected(response)
    expect(await countWithEmail(admin.email)).toBe(1)
  })
})

test.describe('CMS-F01-S07-AC03: a rejected request changes nothing', () => {
  test('should leave the users unchanged after rejected create, update and delete', async ({
    request,
  }) => {
    const read = () =>
      Promise.all([
        payload.findByID({ collection: 'users', id: admin.id }),
        payload.count({ collection: 'users' }),
      ])
    const [before, countBefore] = await read()

    expectRejected(
      await request.post(USERS_API, { data: { email: REJECTED_EMAIL, password: FAKE_PASSWORD } }),
    )
    expectRejected(
      await request.patch(`${USERS_API}/${admin.id}`, { data: { email: REJECTED_EMAIL } }),
    )
    expectRejected(await request.delete(`${USERS_API}/${admin.id}`))

    const [after, countAfter] = await read()
    expect(after.email).toBe(before.email)
    expect(after.updatedAt).toBe(before.updatedAt)
    expect(countAfter.totalDocs).toBe(countBefore.totalDocs)
  })
})

test.describe('CMS-F01-S07-AC04: a logged-out visitor has no rights', () => {
  test('should reject reading the user list and a single user without a session', async ({
    request,
  }) => {
    const list = await request.get(USERS_API)
    expectRejected(list)
    expect(await list.text()).not.toContain(admin.email)

    const single = await request.get(`${USERS_API}/${admin.id}`)
    expectRejected(single)
    expect(await single.text()).not.toContain(admin.email)
  })

  test('should return no users to a GraphQL query without a session', async ({ request }) => {
    const body = await graphql(request, '{ Users { docs { id email } } }')
    expect(JSON.stringify(body.errors)).toMatch(NOT_ALLOWED)
    expect(JSON.stringify(body)).not.toContain(admin.email)
  })

  test('should report no current user without a session', async ({ request }) => {
    expect(await currentUser(request)).toBeNull()
  })
})

test.describe('CMS-F01-S07-AC05: account removed while signed in', () => {
  test('should deny the next request after the administrator account is removed', async ({
    playwright,
    baseURL,
  }) => {
    const removed = await createTestAdmin()
    const session = await signedInSession(playwright, baseURL, removed)
    try {
      expect(await currentUser(session)).not.toBeNull()

      await removed.remove()

      expect(await currentUser(session)).toBeNull()
      expectRejected(await session.get(USERS_API))
      expectRejected(
        await session.patch(`${USERS_API}/${admin.id}`, { data: { email: REJECTED_EMAIL } }),
      )
    } finally {
      await session.dispose()
    }
  })
})

test.describe('CMS-F01-S07-AC06: authorization is checked on the server', () => {
  test('should accept the same requests from a signed-in administrator', async ({
    playwright,
    baseURL,
  }) => {
    const session = await signedInSession(playwright, baseURL, admin)
    try {
      // REST: list, create and delete succeed with a session.
      const list = await session.get(USERS_API)
      expect(list.ok()).toBe(true)
      expect(await list.text()).toContain(admin.email)

      const created = await session.post(USERS_API, {
        data: { email: REJECTED_EMAIL, password: FAKE_PASSWORD },
      })
      expect(created.ok()).toBe(true)
      const { doc } = await created.json()
      expect((await session.delete(`${USERS_API}/${doc.id}`)).ok()).toBe(true)
      expect(await countWithEmail(REJECTED_EMAIL)).toBe(0)

      // GraphQL: the query used in the AC04 test is valid, so it was denied for the session.
      const body = await graphql(session, '{ Users { docs { id email } } }')
      expect(body.errors).toBeUndefined()
      expect(JSON.stringify(body)).toContain(admin.email)
    } finally {
      await session.dispose()
    }
  })
})
