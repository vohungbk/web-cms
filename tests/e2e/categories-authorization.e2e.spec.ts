import { randomBytes } from 'node:crypto'
import { expect, test, type PlaywrightWorkerArgs } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config'
import { CATEGORY_NAME_MAX, CATEGORY_NAME_TOO_LONG } from '../../src/lib/validation/category'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const CATEGORIES_API = '/api/categories'
const REJECTED_STATUSES = [401, 403]

// Unique per run, so the specs never clash with real categories. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

let payload: Payload
let admin: TestAdmin

const findBySlug = async (slug: string) =>
  (await payload.find({ collection: 'categories', where: { slug: { equals: slug } }, limit: 1 }))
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
  await payload.delete({ collection: 'categories', where: { slug: { like: tag } } })
  await admin.remove()
})

test.describe('CMS-F11-S01-AC02: access needs a session', () => {
  test('should reject reading categories without a session', async ({ request }) => {
    expect(REJECTED_STATUSES).toContain((await request.get(CATEGORIES_API)).status())
  })

  test('should reject creating a category without a session', async ({ request }) => {
    const slug = `${tag}-denied`

    const response = await request.post(CATEGORIES_API, { data: { name: 'Denied', slug } })

    expect(REJECTED_STATUSES).toContain(response.status())
    expect(await findBySlug(slug)).toBeUndefined()
  })
})

test.describe('CMS-F11-S03-AC05: rules are checked on the server', () => {
  test('should reject a name over 60 characters sent straight to the API', async ({
    playwright,
    baseURL,
  }) => {
    const slug = `${tag}-api-long`
    const session = await signedInSession(playwright, baseURL)
    try {
      const response = await session.post(CATEGORIES_API, {
        data: { name: 'a'.repeat(CATEGORY_NAME_MAX + 1), slug },
      })

      expect(response.status()).toBe(400)
      expect(JSON.stringify(await response.json())).toContain(CATEGORY_NAME_TOO_LONG)
      expect(await findBySlug(slug)).toBeUndefined()
    } finally {
      await session.dispose()
    }
  })

  test('should reject a duplicate slug sent straight to the API', async ({
    playwright,
    baseURL,
  }) => {
    const slug = `${tag}-api-dup`
    await payload.create({ collection: 'categories', data: { name: 'First', slug } })
    const session = await signedInSession(playwright, baseURL)
    try {
      const response = await session.post(CATEGORIES_API, { data: { name: 'Second', slug } })

      expect(response.status()).toBe(400)
    } finally {
      await session.dispose()
    }
  })
})
