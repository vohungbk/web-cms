import { randomBytes } from 'node:crypto'
import { expect, test, type APIRequestContext } from '@playwright/test'

// CMS-F13-S04: a short check after each deploy. It reads only through the public site and the
// admin API, so it works on staging and production. It never prints the credentials.
const EMAIL = process.env.SMOKE_ADMIN_EMAIL
const PASSWORD = process.env.SMOKE_ADMIN_PASSWORD

// Unique per run, so the page never clashes with real content. It is deleted at the end.
const slug = `smoke-${randomBytes(4).toString('hex')}`
const title = `Smoke test ${slug}`

function requireAdmin() {
  if (!EMAIL || !PASSWORD) {
    throw new Error('SMOKE_ADMIN_EMAIL and SMOKE_ADMIN_PASSWORD are required. See .env.example.')
  }
  return { email: EMAIL, password: PASSWORD }
}

async function signInApi(request: APIRequestContext) {
  const response = await request.post('/api/users/login', { data: requireAdmin() })
  expect(response.status(), 'admin sign-in through the API').toBe(200)
}

test.describe('public pages (CMS-F13-S04-AC01)', () => {
  test('should load the home page over a working site', async ({ page }) => {
    const response = await page.goto('/')
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  // The sitemap reads the database, so it also shows that the database answers.
  test('should serve the sitemap from the database', async ({ request }) => {
    const response = await request.get('/sitemap.xml')
    expect(response.status()).toBe(200)
    expect(await response.text()).toContain('<urlset')
  })

  test('should show the not found page for an unknown address', async ({ request }) => {
    expect((await request.get(`/${slug}-missing`)).status()).toBe(404)
  })
})

test.describe('CMS sign-in (CMS-F13-S04-AC02)', () => {
  test('should show the sign-in form at the admin address', async ({ page }) => {
    await page.goto('/admin/login')
    await expect(page.getByLabel('Email')).toBeVisible()
    await expect(page.getByLabel('Password')).toBeVisible()
  })

  test('should open the dashboard when the administrator signs in', async ({ page }) => {
    const { email, password } = requireAdmin()
    await page.goto('/admin/login')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Login' }).click()
    await expect(page.locator('.dashboard')).toBeVisible()
  })
})

test.describe('publish and view (CMS-F13-S04-AC03)', () => {
  test('should show a page to a visitor after an administrator publishes it', async ({
    request,
    browser,
  }) => {
    await signInApi(request)
    const created = await request.post('/api/pages', {
      data: { title, slug, _status: 'published' },
    })
    expect(created.status(), 'publish a page').toBe(201)
    const { doc } = (await created.json()) as { doc: { id: number | string } }

    try {
      // A visitor has no session, so a fresh context is used.
      const visitor = await browser.newContext({ baseURL: test.info().project.use.baseURL })
      const page = await visitor.newPage()
      const response = await page.goto(`/${slug}`)
      expect(response?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
      await visitor.close()
    } finally {
      const removed = await request.delete(`/api/pages/${doc.id}`)
      expect(removed.ok(), 'remove the smoke page').toBe(true)
    }
  })
})
