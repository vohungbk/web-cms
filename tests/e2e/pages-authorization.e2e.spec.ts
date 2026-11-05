import { randomBytes } from 'node:crypto'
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

const PAGES_API = '/api/pages'
const GRAPHQL_API = '/api/graphql'
const REJECTED_STATUSES = [401, 403]
const NOT_ALLOWED = /not allowed|forbidden|unauthori[sz]ed/i

// Unique per run, so the specs never clash with real pages. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

let payload: Payload
let admin: TestAdmin

function expectRejected(response: APIResponse) {
  expect(REJECTED_STATUSES).toContain(response.status())
}

async function graphql(request: APIRequestContext, query: string) {
  return (await request.post(GRAPHQL_API, { data: { query } })).json()
}

const createPage = (slug: string, status: 'draft' | 'published' = 'draft') =>
  payload.create({ collection: 'pages', data: { title: `${tag} ${slug}`, slug, _status: status } })

const findBySlug = async (slug: string) =>
  (
    await payload.find({
      collection: 'pages',
      where: { slug: { equals: slug } },
      draft: true,
      limit: 1,
    })
  ).docs[0]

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
  // Safety net: if a write was ever accepted by mistake, do not leave the page behind.
  await payload.delete({ collection: 'pages', where: { slug: { like: tag } } })
  await admin.remove()
})

test.describe('CMS-F02-S09-AC01: create or update without a session is rejected', () => {
  test('should reject creating a page without a session', async ({ request }) => {
    const slug = `${tag}-create`
    const response = await request.post(PAGES_API, { data: { title: 'Denied', slug } })

    expectRejected(response)
    expect(await findBySlug(slug)).toBeUndefined()
  })

  test('should reject updating a page without a session', async ({ request }) => {
    const slug = `${tag}-update`
    const doc = await createPage(slug)

    const response = await request.patch(`${PAGES_API}/${doc.id}`, { data: { title: 'Changed' } })

    expectRejected(response)
    const after = await findBySlug(slug)
    expect(after?.title).toBe(doc.title)
    expect(after?.updatedAt).toBe(doc.updatedAt)
  })

  test('should reject creating and updating a page through GraphQL without a session', async ({
    request,
  }) => {
    const slug = `${tag}-graphql`
    const doc = await createPage(`${tag}-graphql-existing`)

    const created = await graphql(
      request,
      `mutation { createPage(data: { title: "Denied", slug: "${slug}" }) { id } }`,
    )
    const updated = await graphql(
      request,
      `mutation { updatePage(id: ${doc.id}, data: { title: "Changed" }) { id } }`,
    )

    expect(JSON.stringify(created.errors)).toMatch(NOT_ALLOWED)
    expect(JSON.stringify(updated.errors)).toMatch(NOT_ALLOWED)
    expect(await findBySlug(slug)).toBeUndefined()
    expect((await findBySlug(`${tag}-graphql-existing`))?.title).toBe(doc.title)
  })

  test('should treat an invalid session token as no session', async ({ playwright, baseURL }) => {
    const slug = `${tag}-bad-token`
    const doc = await createPage(`${tag}-bad-token-existing`)
    const session = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Cookie: 'payload-token=not-a-valid-token' },
    })
    try {
      expectRejected(await session.post(PAGES_API, { data: { title: 'Denied', slug } }))
      expectRejected(await session.patch(`${PAGES_API}/${doc.id}`, { data: { title: 'Changed' } }))
      expect(await findBySlug(slug)).toBeUndefined()
    } finally {
      await session.dispose()
    }
  })
})

test.describe('CMS-F02-S09-AC02: delete or publish without a session is rejected', () => {
  test('should reject deleting a page without a session', async ({ request }) => {
    const slug = `${tag}-delete`
    const doc = await createPage(slug, 'published')

    expectRejected(await request.delete(`${PAGES_API}/${doc.id}`))

    expect(await findBySlug(slug)).toBeDefined()
  })

  test('should reject deleting pages in bulk without a session', async ({ request }) => {
    const slug = `${tag}-bulk`
    await createPage(slug)

    const response = await request.delete(
      `${PAGES_API}?where[slug][equals]=${encodeURIComponent(slug)}`,
    )

    expectRejected(response)
    expect(await findBySlug(slug)).toBeDefined()
  })

  test('should reject publishing a page without a session', async ({ request }) => {
    const slug = `${tag}-publish`
    const doc = await createPage(slug)

    expectRejected(
      await request.patch(`${PAGES_API}/${doc.id}`, { data: { _status: 'published' } }),
    )

    expect((await findBySlug(slug))?._status).toBe('draft')
  })

  test('should reject creating a page that is already published without a session', async ({
    request,
  }) => {
    const slug = `${tag}-create-published`

    const response = await request.post(PAGES_API, {
      data: { title: 'Denied', slug, _status: 'published' },
    })

    expectRejected(response)
    expect(await findBySlug(slug)).toBeUndefined()
  })

  test('should reject unpublishing a page without a session', async ({ request }) => {
    const slug = `${tag}-unpublish`
    const doc = await createPage(slug, 'published')

    expectRejected(await request.patch(`${PAGES_API}/${doc.id}`, { data: { _status: 'draft' } }))

    expect((await findBySlug(slug))?._status).toBe('published')
  })

  test('should reject restoring an older version without a session', async ({ request }) => {
    const slug = `${tag}-restore`
    const doc = await createPage(slug, 'published')
    await payload.update({ collection: 'pages', id: doc.id, data: { title: `${tag} Newer` } })
    const { docs } = await payload.findVersions({
      collection: 'pages',
      where: { parent: { equals: doc.id } },
      limit: 1,
      sort: 'createdAt',
    })

    expectRejected(await request.post(`${PAGES_API}/versions/${docs[0].id}`))

    expect((await findBySlug(slug))?.title).toBe(`${tag} Newer`)
  })

  test('should reject deleting and publishing through GraphQL without a session', async ({
    request,
  }) => {
    const slug = `${tag}-graphql-publish`
    const doc = await createPage(slug)

    const published = await graphql(
      request,
      `mutation { updatePage(id: ${doc.id}, data: { _status: published }) { id } }`,
    )
    const deleted = await graphql(request, `mutation { deletePage(id: ${doc.id}) { id } }`)

    expect(JSON.stringify(published.errors)).toMatch(NOT_ALLOWED)
    expect(JSON.stringify(deleted.errors)).toMatch(NOT_ALLOWED)
    expect((await findBySlug(slug))?._status).toBe('draft')
  })
})

test.describe('CMS-F02-S09-AC03: a signed-in administrator is accepted', () => {
  test('should accept create, update, publish and delete from a signed-in administrator', async ({
    playwright,
    baseURL,
  }) => {
    const slug = `${tag}-admin`
    const session = await signedInSession(playwright, baseURL)
    try {
      const created = await session.post(PAGES_API, { data: { title: `${tag} Admin`, slug } })
      expect(created.ok()).toBe(true)
      const { doc } = await created.json()

      const updated = await session.patch(`${PAGES_API}/${doc.id}`, {
        data: { title: `${tag} Renamed` },
      })
      expect(updated.ok()).toBe(true)
      expect((await findBySlug(slug))?.title).toBe(`${tag} Renamed`)

      const published = await session.patch(`${PAGES_API}/${doc.id}`, {
        data: { _status: 'published' },
      })
      expect(published.ok()).toBe(true)
      expect((await findBySlug(slug))?._status).toBe('published')

      expect((await session.delete(`${PAGES_API}/${doc.id}`)).ok()).toBe(true)
      expect(await findBySlug(slug)).toBeUndefined()
    } finally {
      await session.dispose()
    }
  })

  test('should accept the same GraphQL mutations from a signed-in administrator', async ({
    playwright,
    baseURL,
  }) => {
    const slug = `${tag}-admin-graphql`
    const session = await signedInSession(playwright, baseURL)
    try {
      const created = await graphql(
        session,
        `mutation { createPage(data: { title: "${tag} Graph", slug: "${slug}" }) { id } }`,
      )
      expect(created.errors).toBeUndefined()

      const id = created.data.createPage.id
      const deleted = await graphql(session, `mutation { deletePage(id: ${id}) { id } }`)
      expect(deleted.errors).toBeUndefined()
      expect(await findBySlug(slug)).toBeUndefined()
    } finally {
      await session.dispose()
    }
  })
})
