import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, createTestUser, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin
let user: TestAdmin

test.beforeEach(async () => {
  admin = await createTestAdmin()
  user = await createTestUser('administrator')
})

test.afterEach(async () => {
  await Promise.all([admin?.remove(), user?.remove()])
})

async function signInAs(page: Page, account: TestAdmin) {
  const response = await page.request.post('/api/users/login', {
    data: { email: account.email, password: account.password },
  })
  expect(response).toBeOK()
}

async function setRole(role: 'administrator' | 'editor') {
  const payload = await getPayload({ config })
  await payload.update({ collection: 'users', id: user.id, data: { role } })
}

const readSettings = (page: Page) => page.request.get('/api/globals/siteSettings')

test.describe('a role change applies on the next request (CMS-F12-S05)', () => {
  test('should take permissions away on the next request of a signed-in user (AC01, AC02)', async ({
    page,
  }) => {
    await signInAs(page, user)
    expect((await readSettings(page)).status()).toBe(200)

    await setRole('editor')

    expect((await readSettings(page)).status()).toBe(403)
    expect((await page.request.get('/api/services')).status()).toBe(200)
  })

  test('should give permissions on the next request when an editor is promoted (AC01)', async ({
    page,
  }) => {
    await setRole('editor')
    await signInAs(page, user)
    expect((await readSettings(page)).status()).toBe(403)

    await setRole('administrator')

    expect((await readSettings(page)).status()).toBe(200)
  })

  test('should show a saved confirmation when an administrator changes a role (AC03)', async ({
    page,
  }) => {
    await signInAs(page, admin)
    await page.goto(`/admin/collections/users/${user.id}`)

    await page.locator('#field-role').click()
    await page.getByRole('option', { name: 'Editor', exact: true }).click()
    await page.getByRole('button', { name: 'Save' }).click()

    await expect(page.getByText(/updated successfully/i).first()).toBeVisible()
    const payload = await getPayload({ config })
    expect((await payload.findByID({ collection: 'users', id: user.id })).role).toBe('editor')
  })
})
