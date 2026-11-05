import { randomBytes } from 'node:crypto'
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
  type PlaywrightWorkerArgs,
} from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const PAGES_API = '/api/pages'
const LIST_URL = '/admin/collections/pages'
const LOCKED = 423
// The lock lasts 5 minutes after the editor's last activity (CMS-F02 E2).
const LOCK_SECONDS = 300

// Unique per run, so the specs never clash with real pages. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

let payload: Payload
let editor: TestAdmin
let other: TestAdmin

test.beforeAll(async () => {
  payload = await getPayload({ config })
  editor = await createTestAdmin()
  other = await createTestAdmin()
})

test.afterAll(async () => {
  // Deleting the pages also clears their locks, which must go before the users do.
  await payload.delete({ collection: 'pages', where: { slug: { like: tag } } })
  await Promise.all([editor.remove(), other.remove()])
})

const createPage = (slug: string) =>
  payload.create({
    collection: 'pages',
    data: { title: `${tag} ${slug}`, slug, _status: 'draft' },
  })

const titleOf = async (id: number | string) =>
  (await payload.findByID({ collection: 'pages', id, draft: true })).title

async function exists(id: number | string) {
  const { totalDocs } = await payload.count({ collection: 'pages', where: { id: { equals: id } } })
  return totalDocs > 0
}

// The editor holds the lock, last active `idleSeconds` ago. The lock's own timestamp is what
// Payload compares with the 5 minute limit, so it is set directly instead of waiting.
async function lockPage(id: number, idleSeconds = 0) {
  const lock = await payload.create({
    collection: 'payload-locked-documents',
    data: {
      document: { relationTo: 'pages', value: id },
      // The Postgres ids are numbers; the helper types them as number | string.
      user: { relationTo: 'users', value: Number(editor.id) },
    },
  })
  const { pool } = payload.db as unknown as {
    pool: { query: (sql: string, values: unknown[]) => Promise<unknown> }
  }
  await pool.query('update payload_locked_documents set updated_at = $1 where id = $2', [
    new Date(Date.now() - idleSeconds * 1000),
    lock.id,
  ])
}

async function signedInSession(
  playwright: PlaywrightWorkerArgs['playwright'],
  baseURL: string | undefined,
  who: TestAdmin,
) {
  const session = await playwright.request.newContext({ baseURL })
  const login = await session.post('/api/users/login', {
    data: { email: who.email, password: who.password },
  })
  expect(login.ok()).toBe(true)
  return session
}

async function withSession<T>(
  playwright: PlaywrightWorkerArgs['playwright'],
  baseURL: string | undefined,
  who: TestAdmin,
  run: (session: APIRequestContext) => Promise<T>,
) {
  const session = await signedInSession(playwright, baseURL, who)
  try {
    return await run(session)
  } finally {
    await session.dispose()
  }
}

async function signIn(page: Page, who: TestAdmin) {
  const response = await page.request.post('/api/users/login', {
    data: { email: who.email, password: who.password },
  })
  expect(response).toBeOK()
}

test.describe('CMS-F02-S10-AC02: a save is not allowed while another administrator holds the lock', () => {
  test('should reject a save from another administrator', async ({ playwright, baseURL }) => {
    const doc = await createPage(`${tag}-save`)
    await lockPage(doc.id)

    const response = await withSession(playwright, baseURL, other, (session) =>
      session.patch(`${PAGES_API}/${doc.id}`, { data: { title: `${tag} Changed` } }),
    )

    expect(response.status()).toBe(LOCKED)
    expect(await titleOf(doc.id)).toBe(doc.title)
  })

  test('should reject a delete from another administrator', async ({ playwright, baseURL }) => {
    const doc = await createPage(`${tag}-delete`)
    await lockPage(doc.id)

    const response = await withSession(playwright, baseURL, other, (session) =>
      session.delete(`${PAGES_API}/${doc.id}`),
    )

    expect(response.status()).toBe(LOCKED)
    expect(await exists(doc.id)).toBe(true)
  })

  test('should reject a publish from another administrator', async ({ playwright, baseURL }) => {
    const doc = await createPage(`${tag}-publish`)
    await lockPage(doc.id)

    const response = await withSession(playwright, baseURL, other, (session) =>
      session.patch(`${PAGES_API}/${doc.id}`, { data: { _status: 'published' } }),
    )

    expect(response.status()).toBe(LOCKED)
    expect((await payload.findByID({ collection: 'pages', id: doc.id, draft: true }))._status).toBe(
      'draft',
    )
  })

  test('should let the administrator who holds the lock save', async ({ playwright, baseURL }) => {
    const doc = await createPage(`${tag}-owner`)
    await lockPage(doc.id)

    const response = await withSession(playwright, baseURL, editor, (session) =>
      session.patch(`${PAGES_API}/${doc.id}`, { data: { title: `${tag} Mine` } }),
    )

    expect(response.ok()).toBe(true)
    expect(await titleOf(doc.id)).toBe(`${tag} Mine`)
  })
})

test.describe('CMS-F02-S10-AC03: the lock ends after 5 minutes without activity', () => {
  test('should still reject a save just under 5 minutes after the last activity', async ({
    playwright,
    baseURL,
  }) => {
    const doc = await createPage(`${tag}-under`)
    await lockPage(doc.id, LOCK_SECONDS - 5)

    const response = await withSession(playwright, baseURL, other, (session) =>
      session.patch(`${PAGES_API}/${doc.id}`, { data: { title: `${tag} Changed` } }),
    )

    expect(response.status()).toBe(LOCKED)
    expect(await titleOf(doc.id)).toBe(doc.title)
  })

  test('should allow a save just over 5 minutes after the last activity', async ({
    playwright,
    baseURL,
  }) => {
    const doc = await createPage(`${tag}-over`)
    await lockPage(doc.id, LOCK_SECONDS + 5)

    const response = await withSession(playwright, baseURL, other, (session) =>
      session.patch(`${PAGES_API}/${doc.id}`, { data: { title: `${tag} Changed` } }),
    )

    expect(response.ok()).toBe(true)
    expect(await titleOf(doc.id)).toBe(`${tag} Changed`)
  })

  test('should allow a delete once the lock has expired', async ({ playwright, baseURL }) => {
    const doc = await createPage(`${tag}-expired-delete`)
    await lockPage(doc.id, LOCK_SECONDS + 5)

    const response = await withSession(playwright, baseURL, other, (session) =>
      session.delete(`${PAGES_API}/${doc.id}`),
    )

    expect(response.ok()).toBe(true)
    expect(await exists(doc.id)).toBe(false)
  })
})

test.describe('editor screen', () => {
  test('should show a read-only page with a message when another administrator is editing (CMS-F02-S10-AC01)', async ({
    page,
  }) => {
    const doc = await createPage(`${tag}-screen`)
    await lockPage(doc.id)
    await signIn(page, other)

    await page.goto(`${LIST_URL}/${doc.id}`)

    await expect(page.getByRole('heading', { name: 'Document locked' })).toBeVisible()
    await expect(page.getByText(editor.email)).toBeVisible()
    await expect(page.getByText('is currently editing this document')).toBeVisible()

    await page.getByRole('button', { name: 'View read-only' }).click()

    await expect(page.locator('#field-title')).toBeDisabled()
    await expect(page.locator('#field-slug')).toBeDisabled()
    expect(await titleOf(doc.id)).toBe(doc.title)
  })

  test('should open the page for editing after the lock has expired (CMS-F02-S10-AC03)', async ({
    page,
  }) => {
    const doc = await createPage(`${tag}-screen-expired`)
    await lockPage(doc.id, LOCK_SECONDS + 5)
    await signIn(page, other)

    await page.goto(`${LIST_URL}/${doc.id}`)

    await expect(page.locator('#field-title')).toBeEnabled()
    await expect(page.getByRole('heading', { name: 'Document locked' })).toBeHidden()
  })
})
