import { randomBytes } from 'node:crypto'
import { expect, test, type Page, type PlaywrightWorkerArgs } from '@playwright/test'
import { getPayload, type Payload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

const URL = '/admin/globals/siteSettings'
const API = '/api/globals/siteSettings'
const LOCKED = 423
const LOCK_SECONDS = 300
const SAVE = 'Save'

// Unique per run, so the specs never clash with real data.
const tag = `e2e${randomBytes(3).toString('hex')}`

// A valid 1x1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

let payload: Payload
let admin: TestAdmin
let other: TestAdmin
// The settings are one record shared with real use: keep it and put it back afterwards.
let saved: {
  siteName?: string | null
  tagline?: string | null
  contactEmail?: string | null
  contactPhone?: string | null
  footerContent?: object | null
} = {}

const toast = (page: Page, type: 'success' | 'error') =>
  page.locator(`[data-sonner-toast][data-type="${type}"]`).first()

const query = (sql: string, values: unknown[] = []) =>
  (
    payload.db as unknown as {
      pool: { query: (sql: string, values: unknown[]) => Promise<unknown> }
    }
  ).pool.query(sql, values)

const stored = () => payload.findGlobal({ slug: 'siteSettings', depth: 0 })

// "First run": no settings row at all.
const removeRecord = () => query('delete from site_settings')

const seed = (data: { siteName: string; tagline?: string; logo?: number }) =>
  payload.updateGlobal({ slug: 'siteSettings', data })

const seedLogo = (name: string) =>
  payload.create({
    collection: 'media',
    data: { alt: 'Logo' },
    file: { data: PNG, mimetype: 'image/png', name, size: PNG.length },
  })

async function signIn(page: Page, who = admin) {
  const response = await page.request.post('/api/users/login', {
    data: { email: who.email, password: who.password },
  })
  expect(response).toBeOK()
}

async function sessionFor(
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

// `who` holds the lock, last active `idleSeconds` ago. The lock's own timestamp is what Payload
// compares with the 5 minute limit, so it is set directly instead of waiting.
async function lockSettings(who: TestAdmin, idleSeconds = 0) {
  const lock = await payload.create({
    collection: 'payload-locked-documents',
    data: { globalSlug: 'siteSettings', user: { relationTo: 'users', value: Number(who.id) } },
  })
  await query('update payload_locked_documents set updated_at = $1 where id = $2', [
    new Date(Date.now() - idleSeconds * 1000),
    lock.id,
  ])
}

const clearLocks = () =>
  payload.delete({
    collection: 'payload-locked-documents',
    where: { globalSlug: { equals: 'siteSettings' } },
  })

test.beforeAll(async () => {
  payload = await getPayload({ config })
  admin = await createTestAdmin()
  other = await createTestAdmin()
  saved = await stored()
})

test.afterEach(async () => {
  await clearLocks()
})

test.afterAll(async () => {
  await clearLocks()
  await payload.delete({ collection: 'media', where: { filename: { like: tag } } })
  if (saved.siteName) {
    await payload.updateGlobal({
      slug: 'siteSettings',
      data: {
        siteName: saved.siteName,
        tagline: saved.tagline ?? null,
        contactEmail: saved.contactEmail ?? null,
        contactPhone: saved.contactPhone ?? null,
        footerContent: saved.footerContent as never,
      },
    })
  } else await removeRecord()
  await Promise.all([admin?.remove(), other?.remove()])
})

test.describe('CMS-F07-S01: open Site Settings', () => {
  test('should send a signed-out visitor to the Sign In screen (S01-AC04, permission denied)', async ({
    page,
  }) => {
    await page.goto(URL)

    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('should load the screen with the saved values (S01-AC01, S01-AC04, S02-AC01)', async ({
    page,
  }) => {
    await seed({ siteName: `${tag} Acme`, tagline: `${tag} We build` })
    await signIn(page)

    await page.goto(URL)

    await expect(page.locator('#field-siteName')).toHaveValue(`${tag} Acme`)
    await expect(page.locator('#field-tagline')).toHaveValue(`${tag} We build`)
    await expect(page.getByText('Logo', { exact: true })).toBeVisible()
  })

  test('should show blank fields when no record exists yet (S01-AC02, S01-AC03)', async ({
    page,
  }) => {
    await removeRecord()
    await signIn(page)

    await page.goto(URL)

    await expect(page.locator('#field-siteName')).toHaveValue('')
    await expect(page.locator('#field-tagline')).toHaveValue('')
    await expect(page.getByRole('button', { name: SAVE })).toBeVisible()
  })

  test('should keep the public site working with safe defaults when no record exists (S01-AC02)', async ({
    page,
  }) => {
    await removeRecord()

    const response = await page.goto('/')

    expect(response?.status()).toBe(200)
    await expect(page.getByRole('banner')).toContainText('Web CMS')
  })
})

test.describe('CMS-F07-S02 and S07: edit and save', () => {
  test.beforeEach(async ({ page }) => {
    await seed({ siteName: `${tag} Start`, tagline: `${tag} Start tagline` })
    await signIn(page)
    await page.goto(URL)
  })

  test('should store valid values and show a saved confirmation (S02-AC06, S07-AC01, S11-AC02)', async ({
    page,
  }) => {
    await page.locator('#field-siteName').fill(`${tag} Acme`)
    await page.locator('#field-tagline').fill(`${tag} New tagline`)

    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'success')).toBeVisible()
    expect(await stored()).toMatchObject({
      siteName: `${tag} Acme`,
      tagline: `${tag} New tagline`,
    })
  })

  test('should show an error and save nothing when the site name is empty (S02-AC02, S07-AC04, S11-AC03)', async ({
    page,
  }) => {
    await page.locator('#field-siteName').fill('')

    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'error')).toBeVisible()
    await expect(page.getByText('Site name is required.')).toBeVisible()
    expect((await stored()).siteName).toBe(`${tag} Start`)
  })

  test('should accept 80 characters and reject 81 for the site name (S02-AC05)', async ({
    page,
  }) => {
    await page.locator('#field-siteName').fill('a'.repeat(81))
    await page.getByRole('button', { name: SAVE }).click()

    await expect(page.getByText('Site name can have at most 80 characters.')).toBeVisible()
    expect((await stored()).siteName).toBe(`${tag} Start`)

    await page.locator('#field-siteName').fill('a'.repeat(80))
    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'success')).toBeVisible()
    expect((await stored()).siteName).toBe('a'.repeat(80))
  })

  test('should reject a tagline over 120 characters (S02-AC05)', async ({ page }) => {
    await page.locator('#field-tagline').fill('a'.repeat(121))

    await page.getByRole('button', { name: SAVE }).click()

    await expect(page.getByText('Tagline can have at most 120 characters.')).toBeVisible()
    expect((await stored()).tagline).toBe(`${tag} Start tagline`)
  })

  test('should show a loading state and block a second save while saving (S11-AC01)', async ({
    page,
  }) => {
    let release!: () => void
    const gate = new Promise<void>((resolve) => (release = resolve))
    await page.route('**/api/globals/siteSettings**', async (route) => {
      if (route.request().method() !== 'GET') await gate
      await route.continue()
    })
    await page.locator('#field-siteName').fill(`${tag} Slow`)

    await page.getByRole('button', { name: SAVE }).click()

    await expect(page.getByText('Submitting...')).toBeVisible()
    await expect(page.getByRole('button', { name: SAVE })).toBeDisabled()
    release()
    await expect(toast(page, 'success')).toBeVisible()
  })

  test('should show an error message when the server fails (S11-AC03)', async ({ page }) => {
    await page.route('**/api/globals/siteSettings**', async (route) => {
      if (route.request().method() === 'GET') return route.continue()
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ errors: [{ message: 'Something went wrong.' }] }),
      })
    })
    await page.locator('#field-siteName').fill(`${tag} Failed`)

    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'error')).toBeVisible()
    expect((await stored()).siteName).toBe(`${tag} Start`)
  })

  test('should reload the saved values when the administrator cancels (S07-AC03)', async ({
    page,
  }) => {
    await page.locator('#field-siteName').fill(`${tag} Unsaved`)

    await page.getByRole('button', { name: 'Cancel' }).click()

    await expect(page.locator('#field-siteName')).toHaveValue(`${tag} Start`)
    await expect(page).toHaveURL(new RegExp(`${URL}$`))
    expect((await stored()).siteName).toBe(`${tag} Start`)
  })

  test('should show the saved name on the public site after a save (S07-AC02)', async ({
    page,
  }) => {
    await page.locator('#field-siteName').fill(`${tag} Public`)
    await page.getByRole('button', { name: SAVE }).click()
    await expect(toast(page, 'success')).toBeVisible()

    await page.goto('/')

    await expect(page.getByRole('banner')).toContainText(`${tag} Public`)
  })
})

test.describe('CMS-F07-S02: logo', () => {
  test('should store the logo the administrator picks (S02-AC03)', async ({ page }) => {
    const name = `${tag}-pick.png`
    const media = await seedLogo(name)
    await seed({ siteName: `${tag} Logo` })
    await signIn(page)
    await page.goto(URL)
    await page.locator('.upload__listToggler').click()
    const picker = page.locator('.list-drawer')
    await picker.locator('input[type="search"], .search-filter__input').first().fill(`${tag}-pick`)
    await picker.locator('tbody tr', { hasText: name }).getByText(name).first().click()

    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'success')).toBeVisible()
    expect((await stored()).logo).toBe(media.id)
  })

  test('should show the logo in the header, then the site name once the logo is deleted (S02-AC04)', async ({
    page,
  }) => {
    const media = await seedLogo(`${tag}-header.png`)
    await seed({ siteName: `${tag} Brand`, logo: media.id })
    await page.goto('/')
    const logo = page.getByRole('banner').getByRole('img')
    await expect(logo).toBeVisible()
    await expect
      .poll(() => logo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
      .toBe(true)

    await payload.delete({ collection: 'media', id: media.id })
    await seed({ siteName: `${tag} Brand` })
    await page.goto('/')

    await expect(page.getByRole('banner')).toContainText(`${tag} Brand`)
    await expect(page.getByRole('banner').getByRole('img')).toHaveCount(0)
    expect((await stored()).logo ?? null).toBeNull()
  })
})

test.describe('CMS-F07: public access to the logo file', () => {
  test('should let a visitor open the image file but not read the media records', async ({
    request,
  }) => {
    const media = await seedLogo(`${tag}-public.png`)

    const file = await request.get(media.url!)
    const record = await request.get(`/api/media/${media.id}`)
    const list = await request.get('/api/media')

    expect(file.status()).toBe(200)
    expect([401, 403]).toContain(record.status())
    expect([401, 403]).toContain(list.status())
  })
})

test.describe('CMS-F07-S09: authorize writes', () => {
  test('should reject an update with no session and leave the settings unchanged (S09-AC01, S09-AC03)', async ({
    request,
  }) => {
    await seed({ siteName: `${tag} Safe` })

    const response = await request.post(API, { data: { siteName: `${tag} Hacked` } })

    expect([401, 403]).toContain(response.status())
    expect((await stored()).siteName).toBe(`${tag} Safe`)
  })

  test('should reject a read with no session (S01-AC04)', async ({ request }) => {
    const response = await request.get(API)

    expect([401, 403]).toContain(response.status())
  })

  test('should accept an update from a signed-in administrator (S09-AC02)', async ({
    playwright,
    baseURL,
  }) => {
    await seed({ siteName: `${tag} Before` })
    const session = await sessionFor(playwright, baseURL, admin)

    const response = await session.post(API, { data: { siteName: `${tag} After` } })
    await session.dispose()

    expect(response.ok()).toBe(true)
    expect((await stored()).siteName).toBe(`${tag} After`)
  })
})

test.describe('CMS-F07-S10: concurrent save', () => {
  test.beforeEach(async () => {
    await seed({ siteName: `${tag} Locked` })
  })

  test('should show a read-only screen with a message when another administrator is editing (S10-AC01)', async ({
    page,
  }) => {
    await lockSettings(admin)
    await signIn(page, other)

    await page.goto(URL)

    await expect(page.getByRole('heading', { name: 'Document locked' })).toBeVisible()
    await expect(page.getByText(admin.email)).toBeVisible()
    await page.getByRole('button', { name: 'View read-only' }).click()
    await expect(page.locator('#field-siteName')).toBeDisabled()
  })

  test('should not allow another administrator to save while the lock is held (S10-AC02)', async ({
    playwright,
    baseURL,
  }) => {
    await lockSettings(admin)
    const session = await sessionFor(playwright, baseURL, other)

    const response = await session.post(API, { data: { siteName: `${tag} Changed` } })
    await session.dispose()

    expect(response.status()).toBe(LOCKED)
    expect((await stored()).siteName).toBe(`${tag} Locked`)
  })

  test('should still reject a save just under 5 minutes after the last activity (S10-AC03)', async ({
    playwright,
    baseURL,
  }) => {
    await lockSettings(admin, LOCK_SECONDS - 5)
    const session = await sessionFor(playwright, baseURL, other)

    const response = await session.post(API, { data: { siteName: `${tag} Changed` } })
    await session.dispose()

    expect(response.status()).toBe(LOCKED)
  })

  test('should allow editing just over 5 minutes after the last activity (S10-AC03)', async ({
    page,
    playwright,
    baseURL,
  }) => {
    await lockSettings(admin, LOCK_SECONDS + 5)
    await signIn(page, other)
    await page.goto(URL)
    await expect(page.locator('#field-siteName')).toBeEnabled()
    await expect(page.getByRole('heading', { name: 'Document locked' })).toBeHidden()

    const session = await sessionFor(playwright, baseURL, other)
    const response = await session.post(API, { data: { siteName: `${tag} Changed` } })
    await session.dispose()

    expect(response.ok()).toBe(true)
    expect((await stored()).siteName).toBe(`${tag} Changed`)
  })
})

const EMAIL = '#field-contactEmail'
const PHONE = '#field-contactPhone'
const FOOTER = '[contenteditable="true"]'

const textNode = (text: string) => ({
  type: 'text',
  text,
  version: 1,
  format: 0,
  mode: 'normal',
  style: '',
  detail: 0,
})
const footerOf = (...children: object[]) => ({
  root: {
    type: 'root',
    version: 1,
    direction: 'ltr' as const,
    format: '' as const,
    indent: 0,
    children: [
      { type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, children },
    ],
  },
})
const linkNode = (url: string, label: string) => ({
  type: 'link',
  version: 3,
  fields: { linkType: 'custom', url, newTab: false },
  children: [textNode(label)],
  direction: 'ltr',
  format: '',
  indent: 0,
})
const clearContact = () =>
  payload.updateGlobal({
    slug: 'siteSettings',
    data: {
      siteName: `${tag} Contact`,
      contactEmail: null,
      contactPhone: null,
      footerContent: null,
    },
  })

test.describe('CMS-F07-S03: edit contact details', () => {
  test.beforeEach(async ({ page }) => {
    await clearContact()
    await signIn(page)
    await page.goto(URL)
  })

  test('should show optional Contact email and Contact phone fields (S03-AC01)', async ({
    page,
  }) => {
    await expect(page.locator(EMAIL)).toBeVisible()
    await expect(page.locator(PHONE)).toBeVisible()
    await expect(page.locator(EMAIL)).toHaveValue('')
    await expect(page.locator(PHONE)).toHaveValue('')
  })

  test('should store a valid email and phone (S03-AC02, S03-AC04)', async ({ page }) => {
    await page.locator(EMAIL).fill('user@example.com')
    await page.locator(PHONE).fill('+84 (28) 1234-5678')

    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'success')).toBeVisible()
    expect(await stored()).toMatchObject({
      contactEmail: 'user@example.com',
      contactPhone: '+84 (28) 1234-5678',
    })
  })

  test('should show an error and save nothing when the email is invalid (S03-AC02)', async ({
    page,
  }) => {
    await page.locator(EMAIL).fill('user@')

    await page.getByRole('button', { name: SAVE }).click()

    await expect(page.getByText('Enter a valid email.')).toBeVisible()
    expect((await stored()).contactEmail ?? null).toBeNull()
  })

  test('should show an error when the phone has a character that is not allowed (S03-AC03)', async ({
    page,
  }) => {
    await page.locator(PHONE).fill('call me #1')

    await page.getByRole('button', { name: SAVE }).click()

    await expect(
      page.getByText('Phone can only have digits, spaces, plus, hyphen, dot and round brackets.'),
    ).toBeVisible()
    expect((await stored()).contactPhone ?? null).toBeNull()
  })

  test('should accept 30 characters and reject 31 for the phone (S03-AC04)', async ({ page }) => {
    await page.locator(PHONE).fill('1'.repeat(31))
    await page.getByRole('button', { name: SAVE }).click()

    await expect(page.getByText('Phone can have at most 30 characters.')).toBeVisible()
    expect((await stored()).contactPhone ?? null).toBeNull()

    await page.locator(PHONE).fill('1'.repeat(30))
    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'success')).toBeVisible()
    expect((await stored()).contactPhone).toBe('1'.repeat(30))
  })

  test('should save when both are empty (S03-AC05)', async ({ page }) => {
    await page.locator('#field-siteName').fill(`${tag} Empty contact`)

    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'success')).toBeVisible()
    expect((await stored()).contactEmail ?? null).toBeNull()
  })

  test('should reject an invalid email or phone sent straight to the server (S03-AC07)', async ({
    playwright,
    baseURL,
  }) => {
    const session = await sessionFor(playwright, baseURL, admin)

    const badEmail = await session.post(API, {
      data: { siteName: `${tag} A`, contactEmail: 'user@' },
    })
    const badPhone = await session.post(API, {
      data: { siteName: `${tag} A`, contactPhone: 'abc' },
    })
    const longPhone = await session.post(API, {
      data: { siteName: `${tag} A`, contactPhone: '1'.repeat(31) },
    })
    await session.dispose()

    expect(badEmail.status()).toBe(400)
    expect(badPhone.status()).toBe(400)
    expect(longPhone.status()).toBe(400)
    expect((await stored()).siteName).toBe(`${tag} Contact`)
  })
})

test.describe('CMS-F07-S03 and S05: public footer', () => {
  test.beforeEach(clearContact)

  test('should hide the footer when contact details and footer content are empty (S03-AC06)', async ({
    page,
  }) => {
    await page.goto('/')

    await expect(page.getByRole('contentinfo')).toHaveCount(0)
  })

  test('should show only the contact details that are filled (S03-AC06)', async ({ page }) => {
    await payload.updateGlobal({ slug: 'siteSettings', data: { contactEmail: 'hi@example.com' } })

    await page.goto('/')

    const footer = page.getByRole('contentinfo')
    await expect(footer.getByRole('link', { name: 'hi@example.com' })).toHaveAttribute(
      'href',
      'mailto:hi@example.com',
    )
    await expect(footer.locator('a[href^="tel:"]')).toHaveCount(0)
  })

  test('should show the saved footer content on a public page (S05-AC03)', async ({ page }) => {
    await payload.updateGlobal({
      slug: 'siteSettings',
      data: {
        footerContent: footerOf(
          textNode(`${tag} Open 9 to 5 `),
          linkNode('https://example.com', 'Shop'),
        ),
      },
    })

    await page.goto('/')

    const footer = page.getByRole('contentinfo')
    await expect(footer).toContainText(`${tag} Open 9 to 5`)
    await expect(footer.getByRole('link', { name: 'Shop' })).toHaveAttribute(
      'href',
      'https://example.com',
    )
  })

  test('should show an unsafe footer link as plain text (S05-AC03)', async ({ page }) => {
    await payload.updateGlobal({
      slug: 'siteSettings',
      data: { footerContent: footerOf(linkNode('javascript:alert(1)', `${tag} Click me`)) },
    })

    await page.goto('/')

    const footer = page.getByRole('contentinfo')
    await expect(footer).toContainText(`${tag} Click me`)
    await expect(footer.getByRole('link')).toHaveCount(0)
  })
})

test.describe('CMS-F07-S05: edit footer content', () => {
  test.beforeEach(async ({ page }) => {
    await clearContact()
    await signIn(page)
    await page.goto(URL)
  })

  test('should show a Footer content field with formatted text (S05-AC01)', async ({ page }) => {
    await expect(page.getByText('Footer content', { exact: true })).toBeVisible()
    await expect(page.locator(FOOTER).first()).toBeVisible()
  })

  test('should store the footer content and show it on the public site (S05-AC02, S05-AC03)', async ({
    page,
  }) => {
    await page.locator(FOOTER).first().click()
    await page.keyboard.type(`${tag} Footer text`)

    await page.getByRole('button', { name: SAVE }).click()

    await expect(toast(page, 'success')).toBeVisible()
    expect(JSON.stringify((await stored()).footerContent)).toContain(`${tag} Footer text`)
    await page.goto('/')
    await expect(page.getByRole('contentinfo')).toContainText(`${tag} Footer text`)
  })
})
