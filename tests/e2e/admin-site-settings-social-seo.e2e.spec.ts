import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const URL = '/admin/globals/siteSettings'
const API = '/api/globals/siteSettings'
const SAVE = 'Save'
const tag = `e2e${randomBytes(3).toString('hex')}`

let payload: Payload
let admin: TestAdmin
let saved: Awaited<ReturnType<typeof stored>>

const stored = () => payload.findGlobal({ slug: 'siteSettings', depth: 0 })
const toast = (page: Page, type: 'success' | 'error') =>
  page.locator(`[data-sonner-toast][data-type="${type}"]`).first()

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

const seed = (data: Record<string, unknown>) =>
  payload.updateGlobal({
    slug: 'siteSettings',
    data: { siteName: `${tag} Acme`, socialLinks: [], ...data },
  })

test.beforeAll(async () => {
  payload = await getPayload({ config })
  admin = await createTestAdmin()
  saved = await stored()
})

test.afterAll(async () => {
  if (saved.siteName) {
    await payload.updateGlobal({
      slug: 'siteSettings',
      data: {
        siteName: saved.siteName,
        socialLinks: (saved.socialLinks ?? []).map(({ platform, url }) => ({ platform, url })),
        defaultSeoTitle: saved.defaultSeoTitle ?? null,
        defaultSeoDescription: saved.defaultSeoDescription ?? null,
      },
    })
  } else await payload.updateGlobal({ slug: 'siteSettings', data: { siteName: 'Web CMS' } })
  await admin?.remove()
})

test.describe('CMS-F07-S04: social links', () => {
  test.beforeEach(async ({ page }) => {
    await seed({})
    await signIn(page)
  })

  test('should add a social link with a platform and a URL (S04-AC01)', async ({ page }) => {
    await page.goto(URL)

    await page.getByRole('button', { name: /Add Social link/i }).click()
    await page.locator('#field-socialLinks__0__platform').click()
    await page.getByRole('option', { name: 'GitHub' }).click()
    await page.locator('#field-socialLinks__0__url').fill('https://github.com/acme')
    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'success')).toBeVisible()
    expect((await stored()).socialLinks).toMatchObject([
      { platform: 'github', url: 'https://github.com/acme' },
    ])
  })

  test('should edit an existing social link (S04-AC02)', async ({ page }) => {
    await seed({ socialLinks: [{ platform: 'github', url: 'https://github.com/old' }] })
    await page.goto(URL)

    await page.locator('#field-socialLinks__0__url').fill('https://github.com/new')
    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'success')).toBeVisible()
    expect((await stored()).socialLinks).toMatchObject([
      { platform: 'github', url: 'https://github.com/new' },
    ])
  })

  test('should remove a social link (S04-AC03)', async ({ page }) => {
    await seed({ socialLinks: [{ platform: 'x', url: 'https://x.com/acme' }] })
    await page.goto(URL)

    await page.getByRole('button', { name: /Remove Social link/i }).click()
    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'success')).toBeVisible()
    expect((await stored()).socialLinks ?? []).toHaveLength(0)
  })

  test('should show an error and save nothing when the URL is invalid (S04-AC04)', async ({
    page,
  }) => {
    await seed({ socialLinks: [{ platform: 'x', url: 'https://x.com/acme' }] })
    await page.goto(URL)

    await page.locator('#field-socialLinks__0__url').fill('not a link')
    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'error')).toBeVisible()
    expect((await stored()).socialLinks).toMatchObject([{ url: 'https://x.com/acme' }])
  })

  test('should reject a script link sent straight to the server (S04-AC04)', async ({ page }) => {
    const response = await page.request.post(API, {
      data: {
        siteName: `${tag} Acme`,
        socialLinks: [{ platform: 'other', url: 'javascript:alert(1)' }],
      },
    })

    expect(response.status()).toBe(400)
  })

  test('should offer the seven supported platforms (S04-AC05)', async ({ page }) => {
    await page.goto(URL)
    await page.getByRole('button', { name: /Add Social link/i }).click()
    await page.locator('#field-socialLinks__0__platform').click()

    for (const name of [
      'Facebook',
      'Instagram',
      'LinkedIn',
      'X',
      'YouTube',
      'GitHub',
      'Other (URL only)',
    ]) {
      await expect(page.getByRole('option', { name, exact: true })).toBeVisible()
    }
  })

  test('should show the saved links in the footer of the public site (S08-AC02)', async ({
    page,
  }) => {
    await seed({ socialLinks: [{ platform: 'github', url: 'https://github.com/acme' }] })

    await page.goto('/')

    await expect(
      page.getByRole('contentinfo').getByRole('link', { name: 'GitHub' }),
    ).toHaveAttribute('href', 'https://github.com/acme')
  })
})

test.describe('CMS-F07-S06: default SEO', () => {
  test.beforeEach(async ({ page }) => {
    await seed({})
    await signIn(page)
  })

  test('should show the default image, SEO title and description fields (S06-AC01, AC02)', async ({
    page,
  }) => {
    await page.goto(URL)

    await expect(page.getByText('Default social image', { exact: true })).toBeVisible()
    await expect(page.locator('#field-defaultSeoTitle')).toBeVisible()
    await expect(page.locator('#field-defaultSeoDescription')).toBeVisible()
  })

  test('should show an error and save nothing when the title is too long (S06-AC03)', async ({
    page,
  }) => {
    await page.goto(URL)

    await page.locator('#field-defaultSeoTitle').fill('a'.repeat(61))
    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'error')).toBeVisible()
    expect((await stored()).defaultSeoTitle ?? '').toBe('')
  })

  test('should use the saved default title and description on a public page (S06-AC04, S08-AC04)', async ({
    page,
  }) => {
    await seed({ defaultSeoTitle: `${tag} Title`, defaultSeoDescription: `${tag} Description` })

    await page.goto('/')

    await expect(page).toHaveTitle(`${tag} Title`)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      `${tag} Description`,
    )
  })
})
