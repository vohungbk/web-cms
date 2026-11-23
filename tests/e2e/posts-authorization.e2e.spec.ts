import { randomBytes } from 'node:crypto'
import { expect, test, type APIResponse, type PlaywrightWorkerArgs } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const POSTS_API = '/api/posts'
const GRAPHQL_API = '/api/graphql'
const REJECTED_STATUSES = [401, 403]
const NOT_ALLOWED = /not allowed|forbidden|unauthori[sz]ed/i

// Unique per run, so the specs never clash with real posts. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

let payload: Payload
let admin: TestAdmin

const expectRejected = (response: APIResponse) =>
  expect(REJECTED_STATUSES).toContain(response.status())

const createPost = (slug: string, status: 'draft' | 'published' = 'draft') =>
  payload.create({
    collection: 'posts',
    data: { title: `${tag} ${slug}`, slug, excerpt: 'A short excerpt.', _status: status },
  })

const findBySlug = async (slug: string) =>
  (
    await payload.find({
      collection: 'posts',
      where: { slug: { equals: slug } },
      draft: true,
      limit: 1,
    })
  ).docs[0]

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
  // Safety net: if a write was ever accepted by mistake, do not leave the post behind.
  await payload.delete({ collection: 'posts', where: { slug: { like: tag } } })
  await admin.remove()
})

test.describe('CMS-F04-S11-AC01: a create or update without a session is rejected', () => {
  test('should reject creating a post without a session', async ({ request }) => {
    const slug = `${tag}-create`

    expectRejected(
      await request.post(POSTS_API, { data: { title: 'Denied', slug, excerpt: 'Denied.' } }),
    )

    expect(await findBySlug(slug)).toBeUndefined()
  })

  test('should reject updating a post without a session and leave it unchanged', async ({
    request,
  }) => {
    const slug = `${tag}-update`
    const doc = await createPost(slug)

    expectRejected(await request.patch(`${POSTS_API}/${doc.id}`, { data: { title: 'Changed' } }))

    expect((await findBySlug(slug)).title).toBe(doc.title)
  })

  test('should treat an invalid session token as no session', async ({ playwright, baseURL }) => {
    const slug = `${tag}-bad-token`
    const session = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Cookie: 'payload-token=not-a-valid-token' },
    })
    try {
      expectRejected(
        await session.post(POSTS_API, { data: { title: 'Denied', slug, excerpt: 'Denied.' } }),
      )
      expect(await findBySlug(slug)).toBeUndefined()
    } finally {
      await session.dispose()
    }
  })
})

test.describe('CMS-F04-S11-AC02: a delete or publish without a session is rejected', () => {
  test('should reject deleting a post without a session and keep it', async ({ request }) => {
    const slug = `${tag}-delete`
    await createPost(slug)
    const doc = await findBySlug(slug)

    expectRejected(await request.delete(`${POSTS_API}/${doc.id}`))

    expect(await findBySlug(slug)).toBeDefined()
  })

  test('should reject publishing a post without a session and keep it a draft', async ({
    request,
  }) => {
    const slug = `${tag}-publish`
    const doc = await createPost(slug)

    expectRejected(
      await request.patch(`${POSTS_API}/${doc.id}`, { data: { _status: 'published' } }),
    )

    expect((await findBySlug(slug))._status).toBe('draft')
  })

  test('should reject deleting posts in bulk without a session', async ({ request }) => {
    const slug = `${tag}-bulk`
    await createPost(slug)

    expectRejected(
      await request.delete(`${POSTS_API}?where[slug][equals]=${encodeURIComponent(slug)}`),
    )

    expect(await findBySlug(slug)).toBeDefined()
  })

  test('should reject writes through GraphQL without a session', async ({ request }) => {
    const slug = `${tag}-graphql`
    const doc = await createPost(`${tag}-graphql-existing`)
    const run = async (query: string) =>
      JSON.stringify((await (await request.post(GRAPHQL_API, { data: { query } })).json()).errors)

    const created = await run(
      `mutation { createPost(data: { title: "Denied", slug: "${slug}", excerpt: "x" }) { id } }`,
    )
    const updated = await run(
      `mutation { updatePost(id: ${doc.id}, data: { title: "Changed" }) { id } }`,
    )
    const deleted = await run(`mutation { deletePost(id: ${doc.id}) { id } }`)

    for (const errors of [created, updated, deleted]) expect(errors).toMatch(NOT_ALLOWED)
    expect(await findBySlug(slug)).toBeUndefined()
    expect((await findBySlug(`${tag}-graphql-existing`)).title).toBe(doc.title)
  })
})

test.describe('CMS-F04-S11-AC03: a signed-in administrator is accepted', () => {
  test('should accept create, update, publish and delete from a signed-in administrator', async ({
    playwright,
    baseURL,
  }) => {
    const slug = `${tag}-admin`
    const session = await signedInSession(playwright, baseURL)
    try {
      const created = await session.post(POSTS_API, {
        data: { title: `${tag} Admin`, slug, excerpt: 'An excerpt.', _status: 'draft' },
      })
      expect(created.ok()).toBe(true)
      const { id } = (await created.json()).doc

      const updated = await session.patch(`${POSTS_API}/${id}`, { data: { title: `${tag} New` } })
      expect(updated.ok()).toBe(true)
      expect((await findBySlug(slug)).title).toBe(`${tag} New`)

      const published = await session.patch(`${POSTS_API}/${id}`, {
        data: { _status: 'published' },
      })
      expect(published.ok()).toBe(true)
      expect((await findBySlug(slug))._status).toBe('published')

      expect((await session.delete(`${POSTS_API}/${id}`)).ok()).toBe(true)
      expect(await findBySlug(slug)).toBeUndefined()
    } finally {
      await session.dispose()
    }
  })
})
