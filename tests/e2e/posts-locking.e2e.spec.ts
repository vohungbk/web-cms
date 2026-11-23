import { randomBytes } from 'node:crypto'
import { expect, test, type PlaywrightWorkerArgs } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const POSTS_API = '/api/posts'
const LOCKED = 423
// The lock lasts 5 minutes after the editor's last activity (CMS-F04 E4).
const LOCK_SECONDS = 300

// Unique per run, so the specs never clash with real posts. Every slug starts with it.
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
  // Deleting the posts also clears their locks, which must go before the users do.
  await payload.delete({ collection: 'posts', where: { slug: { like: tag } } })
  await Promise.all([editor.remove(), other.remove()])
})

const createPost = (slug: string) =>
  payload.create({
    collection: 'posts',
    data: { title: `${tag} ${slug}`, slug, excerpt: 'A short excerpt.', _status: 'draft' },
  })

const titleOf = async (id: number | string) =>
  (await payload.findByID({ collection: 'posts', id, draft: true })).title

// The editor holds the lock, last active `idleSeconds` ago. The lock's own timestamp is what
// Payload compares with the 5 minute limit, so it is set directly instead of waiting.
async function lockPost(id: number, idleSeconds = 0) {
  const lock = await payload.create({
    collection: 'payload-locked-documents',
    data: {
      document: { relationTo: 'posts', value: id },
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

async function patchAs(
  playwright: PlaywrightWorkerArgs['playwright'],
  baseURL: string | undefined,
  who: TestAdmin,
  id: number,
  data: Record<string, unknown>,
) {
  const session = await playwright.request.newContext({ baseURL })
  try {
    const login = await session.post('/api/users/login', {
      data: { email: who.email, password: who.password },
    })
    expect(login.ok()).toBe(true)
    return await session.patch(`${POSTS_API}/${id}`, { data })
  } finally {
    await session.dispose()
  }
}

test.describe('CMS-F04-S12-AC01 and AC02: a save is not allowed while another administrator holds the lock', () => {
  test('should reject a save from another administrator', async ({ playwright, baseURL }) => {
    const doc = await createPost(`${tag}-save`)
    await lockPost(doc.id)

    const response = await patchAs(playwright, baseURL, other, doc.id, { title: `${tag} Changed` })

    expect(response.status()).toBe(LOCKED)
    expect(await titleOf(doc.id)).toBe(doc.title)
  })

  test('should let the administrator who holds the lock save', async ({ playwright, baseURL }) => {
    const doc = await createPost(`${tag}-owner`)
    await lockPost(doc.id)

    const response = await patchAs(playwright, baseURL, editor, doc.id, { title: `${tag} Mine` })

    expect(response.ok()).toBe(true)
    expect(await titleOf(doc.id)).toBe(`${tag} Mine`)
  })
})

test.describe('CMS-F04-S12-AC03: the lock ends after 5 minutes without activity', () => {
  test('should still reject a save just under 5 minutes after the last activity', async ({
    playwright,
    baseURL,
  }) => {
    const doc = await createPost(`${tag}-under`)
    await lockPost(doc.id, LOCK_SECONDS - 5)

    const response = await patchAs(playwright, baseURL, other, doc.id, { title: `${tag} Changed` })

    expect(response.status()).toBe(LOCKED)
  })

  test('should allow a save just over 5 minutes after the last activity', async ({
    playwright,
    baseURL,
  }) => {
    const doc = await createPost(`${tag}-over`)
    await lockPost(doc.id, LOCK_SECONDS + 5)

    const response = await patchAs(playwright, baseURL, other, doc.id, { title: `${tag} Changed` })

    expect(response.ok()).toBe(true)
    expect(await titleOf(doc.id)).toBe(`${tag} Changed`)
  })
})

test.describe('CMS-F04-S12-AC01: the second administrator sees a read-only editor', () => {
  test('should show a message that another user is editing and no Save button', async ({
    page,
  }) => {
    const doc = await createPost(`${tag}-readonly`)
    await lockPost(doc.id)
    const login = await page.request.post('/api/users/login', {
      data: { email: other.email, password: other.password },
    })
    expect(login).toBeOK()

    await page.goto(`/admin/collections/posts/${doc.id}`)

    await expect(page.getByText(/currently editing/i).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(0)
  })
})
