import { expect, test, type APIResponse } from '@playwright/test'

import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const PROTECTED_ROUTES = [
  '/admin',
  '/admin/collections/users',
  '/admin/collections/users/create',
  '/admin/account',
]

// In dev mode Next.js streams the page (HTTP 200) and puts the redirect in the payload;
// in a production build the same redirect is a plain 3xx. Accept both.
async function redirectTarget(response: APIResponse): Promise<URL> {
  const location = response.headers()['location']
  const isRedirect = response.status() >= 300 && response.status() < 400
  const streamed = (await response.text()).match(/NEXT_REDIRECT;\w+;([^;"\\]+);30\d/)?.[1]
  const target = isRedirect ? location : streamed
  if (!target) throw new Error(`No redirect found in the response (status ${response.status()})`)
  return new URL(target, 'http://localhost')
}

let admin: TestAdmin

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  await admin.remove()
})

test.describe('CMS-F01-S06-AC01 and AC02: Sign In screen, no protected content', () => {
  for (const route of [...PROTECTED_ROUTES, '/admin/does-not-exist']) {
    test(`should show the Sign In screen and no protected content when a visitor without a session opens ${route}`, async ({
      page,
    }) => {
      await page.goto(route)
      await expect(page).toHaveURL(/\/admin\/login/)
      await expect(page.getByLabel('Email')).toBeVisible()
      await expect(page.getByLabel('Password')).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Collections' })).toHaveCount(0)
    })
  }
})

test.describe('CMS-F01-S06-AC02 and AC03: server answer without a session', () => {
  test('should send no protected content in the first response', async ({
    request,
    playwright,
    baseURL,
  }) => {
    // Positive control: the same page does carry the administrator's email when signed in.
    const signedIn = await playwright.request.newContext({ baseURL })
    expect(
      await signedIn.post('/api/users/login', {
        data: { email: admin.email, password: admin.password },
      }),
    ).toBeOK()
    const withSession = await (await signedIn.get('/admin/collections/users')).text()
    await signedIn.dispose()
    expect(withSession).toContain(admin.email)

    const bodies = await Promise.all(
      PROTECTED_ROUTES.map(async (route) => (await request.get(route, { maxRedirects: 0 })).text()),
    )
    bodies.forEach((body, index) => {
      expect(body, PROTECTED_ROUTES[index]).not.toContain(admin.email)
    })
  })

  test('should answer with a redirect to Sign In that keeps the requested route', async ({
    request,
  }) => {
    const targets = await Promise.all(
      PROTECTED_ROUTES.map(async (route) =>
        redirectTarget(await request.get(route, { maxRedirects: 0 })),
      ),
    )
    targets.forEach((target, index) => {
      const route = PROTECTED_ROUTES[index]
      expect(target.pathname, route).toBe('/admin/login')
      if (route !== '/admin') expect(target.searchParams.get('redirect'), route).toBe(route)
    })
  })

  test('should answer with a redirect to Sign In when the session cookie is not valid', async ({
    request,
  }) => {
    const response = await request.get('/admin', {
      maxRedirects: 0,
      headers: { cookie: 'payload-token=not-a-real-token' },
    })
    expect((await redirectTarget(response)).pathname).toBe('/admin/login')
  })
})

test.describe('CMS-F01-S06-AC04: signed-in administrator', () => {
  test('should open each protected route normally for a signed-in administrator', async ({
    page,
  }) => {
    expect(
      await page.request.post('/api/users/login', {
        data: { email: admin.email, password: admin.password },
      }),
    ).toBeOK()

    for (const route of PROTECTED_ROUTES) {
      await page.goto(route)
      await expect(page, route).toHaveURL((url) => url.pathname.replace(/\/$/, '') === route)
      // The admin shell is rendered, so the redirect did not happen.
      await expect(page.getByRole('button', { name: /open menu/i }), route).toBeVisible()
    }
  })
})
