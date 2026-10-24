import { expect, test, type Page } from '@playwright/test'

import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

let admin: TestAdmin

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  await admin?.remove()
})

// Sign in through the API: the cookie lands in the page's browser context.
// The UI sign-in flow has its own specs.
async function openSignedIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
  await page.goto('/admin')
  await expect(page.locator('.dashboard')).toBeVisible()
}

// Click Log out in the admin navigation, as an administrator would.
async function signOutWithTheButton(page: Page) {
  // The Next.js dev indicator sits over the Log out icon and blocks the click in dev mode.
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
  // The navigation is collapsed by default; Log out lives inside it.
  await page.getByRole('button', { name: /open menu/i }).click()
  await page.getByRole('link', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/\/admin\/login/)
}

async function currentUser(page: Page) {
  const { user } = await (await page.request.get('/api/users/me')).json()
  return user
}

test.describe('CMS-F01-S05-AC01: sign out ends the session', () => {
  test('should end the session when the administrator clicks Log out', async ({ page }) => {
    await openSignedIn(page)
    expect(await currentUser(page)).not.toBeNull()

    await signOutWithTheButton(page)
    expect(await currentUser(page)).toBeNull()

    await page.reload()
    await expect(page).toHaveURL(/\/admin\/login/)
    expect(await currentUser(page)).toBeNull()
  })
})

test.describe('CMS-F01-S05-AC02: Sign In screen after sign out', () => {
  test('should show an empty Sign In form after sign out', async ({ page }) => {
    await openSignedIn(page)
    await signOutWithTheButton(page)

    await expect(page.getByLabel('Email')).toHaveValue('')
    await expect(page.getByLabel('Password')).toHaveValue('')
  })
})

test.describe('CMS-F01-S05-AC03: protected screens after sign out', () => {
  for (const path of ['/admin', '/admin/collections/users', '/admin/account']) {
    test(`should redirect to Sign In when a signed-out visitor opens ${path}`, async ({ page }) => {
      await openSignedIn(page)
      expect(await page.request.post('/api/users/logout')).toBeOK()

      await page.goto(path)
      await expect(page).toHaveURL(/\/admin\/login/)
    })
  }

  test('should not show the dashboard when the browser Back button is used after sign out', async ({
    page,
  }) => {
    await openSignedIn(page)
    await signOutWithTheButton(page)

    await page.goBack()
    await expect(page.getByLabel('Email')).toBeVisible()
  })
})
