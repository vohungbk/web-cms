import { randomBytes } from 'node:crypto'
import { expect, test, type APIResponse, type PlaywrightWorkerArgs } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const SERVICES_API = '/api/services'
const GRAPHQL_API = '/api/graphql'
const REJECTED_STATUSES = [401, 403]
const NOT_ALLOWED = /not allowed|forbidden|unauthori[sz]ed/i

// Unique per run, so the specs never clash with real services. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

let payload: Payload
let admin: TestAdmin

const expectRejected = (response: APIResponse) =>
  expect(REJECTED_STATUSES).toContain(response.status())

const createService = (slug: string) =>
  payload.create({
    collection: 'services',
    data: { title: `${tag} ${slug}`, slug, summary: 'A short summary.', sortOrder: 0 },
  })

const findBySlug = async (slug: string) =>
  (await payload.find({ collection: 'services', where: { slug: { equals: slug } }, limit: 1 }))
    .docs[0]

// A browser-less session that is signed in as the test administrator.
async function signedInSession(
  playwright: PlaywrightWorkerArgs['playwright'],
  baseURL: string | undefined,
) {
  const session = await playwright.request.newContext({ baseURL })
  const login = await session.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(login.ok()).toBe(true)
  return session
}

test.beforeAll(async () => {
  payload = await getPayload({ config })
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  // Safety net: if a write was ever accepted by mistake, do not leave the service behind.
  await payload.delete({ collection: 'services', where: { slug: { like: tag } } })
  await admin.remove()
})

test.describe('CMS-F05-S10-AC01 and AC03: a write without a session is rejected', () => {
  test('should reject creating a service without a session', async ({ request }) => {
    const slug = `${tag}-create`

    expectRejected(
      await request.post(SERVICES_API, {
        data: { title: 'Denied', slug, summary: 'Denied.' },
      }),
    )

    expect(await findBySlug(slug)).toBeUndefined()
  })

  test('should reject updating a service without a session and leave it unchanged', async ({
    request,
  }) => {
    const slug = `${tag}-update`
    const doc = await createService(slug)

    expectRejected(await request.patch(`${SERVICES_API}/${doc.id}`, { data: { title: 'Changed' } }))

    const after = await findBySlug(slug)
    expect(after.title).toBe(doc.title)
    expect(after.updatedAt).toBe(doc.updatedAt)
  })

  test('should reject deleting a service without a session and keep it', async ({ request }) => {
    const slug = `${tag}-delete`
    const doc = await createService(slug)

    expectRejected(await request.delete(`${SERVICES_API}/${doc.id}`))

    expect(await findBySlug(slug)).toBeDefined()
  })

  test('should reject deleting services in bulk without a session', async ({ request }) => {
    const slug = `${tag}-bulk`
    await createService(slug)

    expectRejected(
      await request.delete(`${SERVICES_API}?where[slug][equals]=${encodeURIComponent(slug)}`),
    )

    expect(await findBySlug(slug)).toBeDefined()
  })

  test('should reject creating, updating and deleting through GraphQL without a session', async ({
    request,
  }) => {
    const slug = `${tag}-graphql`
    const doc = await createService(`${tag}-graphql-existing`)
    const run = async (query: string) =>
      JSON.stringify((await (await request.post(GRAPHQL_API, { data: { query } })).json()).errors)

    const created = await run(
      `mutation { createService(data: { title: "Denied", slug: "${slug}", summary: "x", sortOrder: 0 }) { id } }`,
    )
    const updated = await run(
      `mutation { updateService(id: ${doc.id}, data: { title: "Changed" }) { id } }`,
    )
    const deleted = await run(`mutation { deleteService(id: ${doc.id}) { id } }`)

    for (const errors of [created, updated, deleted]) expect(errors).toMatch(NOT_ALLOWED)
    expect(await findBySlug(slug)).toBeUndefined()
    expect((await findBySlug(`${tag}-graphql-existing`)).title).toBe(doc.title)
  })

  test('should treat an invalid session token as no session', async ({ playwright, baseURL }) => {
    const slug = `${tag}-bad-token`
    const session = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Cookie: 'payload-token=not-a-valid-token' },
    })
    try {
      expectRejected(
        await session.post(SERVICES_API, { data: { title: 'Denied', slug, summary: 'Denied.' } }),
      )
      expect(await findBySlug(slug)).toBeUndefined()
    } finally {
      await session.dispose()
    }
  })
})

test.describe('CMS-F05-S10-AC02: a signed-in administrator is accepted', () => {
  test('should accept create, update and delete from a signed-in administrator', async ({
    playwright,
    baseURL,
  }) => {
    const slug = `${tag}-admin`
    const session = await signedInSession(playwright, baseURL)
    try {
      const created = await session.post(SERVICES_API, {
        data: { title: `${tag} Admin`, slug, summary: 'Allowed.' },
      })
      expect(created.ok()).toBe(true)
      const { doc } = await created.json()

      const updated = await session.patch(`${SERVICES_API}/${doc.id}`, {
        data: { title: `${tag} Admin changed` },
      })
      expect(updated.ok()).toBe(true)
      expect((await findBySlug(slug)).title).toBe(`${tag} Admin changed`)

      expect((await session.delete(`${SERVICES_API}/${doc.id}`)).ok()).toBe(true)
      expect(await findBySlug(slug)).toBeUndefined()
    } finally {
      await session.dispose()
    }
  })

  test('should still reject an invalid write from a signed-in administrator', async ({
    playwright,
    baseURL,
  }) => {
    const slug = `${tag}-invalid`
    const session = await signedInSession(playwright, baseURL)
    try {
      const response = await session.post(SERVICES_API, {
        data: { title: `${tag} Invalid`, slug, summary: '' },
      })

      expect(response.status()).toBe(400)
      expect(await findBySlug(slug)).toBeUndefined()
    } finally {
      await session.dispose()
    }
  })
})
