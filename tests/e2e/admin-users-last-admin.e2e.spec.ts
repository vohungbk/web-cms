import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

// The shared database already holds real administrators, so a test cannot reduce it to one
// without deleting real users. The "last administrator" blocks are covered by
// tests/unit/last-administrator.spec.ts. This spec covers the case where another one exists.
let first: TestAdmin
let second: TestAdmin

test.beforeEach(async () => {
  first = await createTestAdmin()
  second = await createTestAdmin()
})

test.afterEach(async () => {
  await Promise.all([first?.remove(), second?.remove()].map((done) => done?.catch(() => {})))
})

async function signInAs(page: Page, account: TestAdmin) {
  const response = await page.request.post('/api/users/login', {
    data: { email: account.email, password: account.password },
  })
  expect(response).toBeOK()
}

test.describe('removing an administrator when another exists (CMS-F12-S04-AC03)', () => {
  test('should delete one of two administrators', async ({ page }) => {
    await signInAs(page, first)

    const response = await page.request.delete(`/api/users/${second.id}`)

    expect(response.status()).toBe(200)
    const payload = await getPayload({ config })
    const { totalDocs } = await payload.count({
      collection: 'users',
      where: { id: { equals: second.id } },
    })
    expect(totalDocs).toBe(0)
  })

  test('should demote one of two administrators', async ({ page }) => {
    await signInAs(page, first)

    const response = await page.request.patch(`/api/users/${second.id}`, {
      data: { role: 'editor' },
    })

    expect(response.status()).toBe(200)
    const payload = await getPayload({ config })
    expect((await payload.findByID({ collection: 'users', id: second.id })).role).toBe('editor')
  })
})
