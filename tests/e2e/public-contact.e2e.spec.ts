import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { ABOUT_SLUG } from '../../src/lib/about'
import { PRIVACY_PATH } from '../../src/lib/contact-page'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { content, paragraph } from './helpers/posts'

// PUB-F06-S01 (View Contact page), S02 (Fill in form), S10 (Show privacy text) and S13 (Navigate
// from Contact). Site Settings and the About page are single records, so the specs run one after
// the other. The settings are changed through the running server, so its cache is refreshed the
// way an administrator's save does, and the original values are put back. An About page that
// already exists is moved aside and put back. Sending a message is in public-contact-form (PUB-F06-S03, S04, S12).
test.describe.configure({ mode: 'serial' })

const tag = `e2e${randomBytes(3).toString('hex')}`
const DESKTOP = { width: 1280, height: 800 }
const TABLET = { width: 768, height: 1024 }
const MOBILE = { width: 375, height: 812 }
const EMAIL = `${tag}@example.com`
const PHONE = '+1 (555) 123-4567'
const SOCIAL = [{ platform: 'linkedin', url: `https://linkedin.com/company/${tag}` }]

let admin: TestAdmin
let aboutId: number | string | undefined
let movedAbout: { id: number | string; status: 'draft' | 'published' } | undefined
let original: {
  contactEmail?: string | null
  contactPhone?: string | null
  socialLinks?: Array<{ platform: string; url: string }> | null
} = {}

async function setSettings(
  page: Page,
  data: { contactEmail: string | null; contactPhone: string | null; socialLinks: unknown[] },
) {
  const login = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(login).toBeOK()
  expect(await page.request.post('/api/globals/siteSettings', { data })).toBeOK()
}

const fullSettings = { contactEmail: EMAIL, contactPhone: PHONE, socialLinks: SOCIAL }
const emptySettings = { contactEmail: null, contactPhone: null, socialLinks: [] }
const form = (page: Page) => page.getByRole('form', { name: 'How can we help?' })

test.beforeAll(async () => {
  admin = await createTestAdmin()
  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({ slug: 'siteSettings', depth: 0 })
  original = {
    contactEmail: settings.contactEmail,
    contactPhone: settings.contactPhone,
    socialLinks: settings.socialLinks?.map(({ platform, url }) => ({ platform, url })) ?? [],
  }

  const existing = await payload.find({
    collection: 'pages',
    where: { slug: { equals: ABOUT_SLUG } },
    limit: 1,
    depth: 0,
  })
  if (existing.docs[0]) {
    movedAbout = { id: existing.docs[0].id, status: existing.docs[0]._status ?? 'draft' }
    await payload.update({
      collection: 'pages',
      id: movedAbout.id,
      data: { slug: `${tag}-moved-about`, _status: movedAbout.status },
    })
  }
  const about = await payload.create({
    collection: 'pages',
    data: {
      title: `${tag} About`,
      slug: ABOUT_SLUG,
      _status: 'published',
      layout: [
        { blockType: 'hero', heading: `${tag} About us` },
        { blockType: 'richText', content: content(paragraph(`${tag} placeholder copy`)) },
        {
          blockType: 'cta',
          heading: `${tag} Talk to us`,
          buttonLabel: 'Contact us',
          buttonLink: '/contact',
        },
      ] as never,
    },
  })
  aboutId = about.id
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.updateGlobal({
    slug: 'siteSettings',
    data: {
      contactEmail: original.contactEmail ?? null,
      contactPhone: original.contactPhone ?? null,
      socialLinks: original.socialLinks ?? [],
    } as never,
  })
  if (aboutId) await payload.delete({ collection: 'pages', id: aboutId })
  if (movedAbout) {
    await payload.update({
      collection: 'pages',
      id: movedAbout.id,
      data: { slug: ABOUT_SLUG, _status: movedAbout.status },
    })
  }
  await admin?.remove()
})

test.describe('View Contact page (PUB-F06-S01)', () => {
  test.use({ viewport: DESKTOP })

  test('should show the contact form when the page loads (AC01)', async ({ page }) => {
    await setSettings(page, fullSettings)
    await page.goto('/contact')

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Let’s talk about what’s next.',
    )
    await expect(form(page)).toBeVisible()
    await expect(form(page).getByRole('button', { name: 'Send' })).toBeVisible()
  })

  test('should show the contact details set in Site Settings (AC02)', async ({ page }) => {
    await setSettings(page, fullSettings)
    await page.goto('/contact')
    const details = page.getByTestId('contact-details')

    await expect(details.getByRole('link', { name: EMAIL })).toHaveAttribute(
      'href',
      `mailto:${EMAIL}`,
    )
    await expect(details.getByRole('link', { name: PHONE })).toHaveAttribute(
      'href',
      'tel:+15551234567',
    )
    await expect(details.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
      'href',
      SOCIAL[0].url,
    )
  })

  test('should show only the email when only the email is set', async ({ page }) => {
    await setSettings(page, { ...emptySettings, contactEmail: EMAIL })
    await page.goto('/contact')
    const details = page.getByTestId('contact-details')

    await expect(details.getByRole('link', { name: EMAIL })).toBeVisible()
    await expect(details.getByText('Give us a call')).toHaveCount(0)
    await expect(details.getByText('Stay connected')).toHaveCount(0)
  })

  test('should hide the details block and keep the form working when nothing is set (AC03)', async ({
    page,
  }) => {
    await setSettings(page, emptySettings)
    await page.goto('/contact')

    await expect(page.getByTestId('contact-details')).toHaveCount(0)
    await expect(form(page)).toBeVisible()
    await page.getByLabel('Name').fill('Alex Morgan')
    await expect(page.getByLabel('Name')).toHaveValue('Alex Morgan')
  })

  test('should open the form empty (AC04)', async ({ page }) => {
    await setSettings(page, fullSettings)
    await page.goto('/contact')

    for (const label of ['Name', 'Email', 'Message']) {
      await expect(page.getByLabel(label)).toHaveValue('')
    }
    // The page has its own route announcer with this role, so only the form is checked.
    await expect(form(page).getByRole('alert')).toHaveCount(0)
  })

  test('should put the details and the form side by side on desktop and tablet, and stack them on mobile', async ({
    page,
  }) => {
    await setSettings(page, fullSettings)
    const sideBySide = async () => {
      const details = await page.getByTestId('contact-details').boundingBox()
      const card = await form(page).boundingBox()
      return !!details && !!card && card.x >= details.x + details.width
    }

    await page.setViewportSize(DESKTOP)
    await page.goto('/contact')
    expect(await sideBySide()).toBe(true)
    await page.setViewportSize(TABLET)
    expect(await sideBySide()).toBe(true)
    await page.setViewportSize(MOBILE)
    expect(await sideBySide()).toBe(false)
  })
})

test.describe('Fill in form (PUB-F06-S02)', () => {
  test.use({ viewport: DESKTOP })

  test('should have a Name field with a visible label (AC01)', async ({ page }) => {
    await page.goto('/contact')
    const name = form(page).getByLabel('Name')

    await expect(form(page).locator('label', { hasText: 'Name' })).toBeVisible()
    await expect(name).toHaveAttribute('type', 'text')
    await expect(name).toBeEditable()
  })

  test('should have an Email field with a visible label (AC02)', async ({ page }) => {
    await page.goto('/contact')
    const email = form(page).getByLabel('Email')

    await expect(form(page).locator('label', { hasText: 'Email' })).toBeVisible()
    await expect(email).toHaveAttribute('type', 'email')
    await email.fill('user@example.com')
    await expect(email).toHaveValue('user@example.com')
  })

  test('should have a Message field with a visible label (AC03)', async ({ page }) => {
    await page.goto('/contact')
    const message = form(page).getByLabel('Message')

    await expect(form(page).locator('label', { hasText: 'Message' })).toBeVisible()
    expect(await message.evaluate((element) => element.tagName)).toBe('TEXTAREA')
    await message.fill('Hello, I have a question.')
    await expect(message).toHaveValue('Hello, I have a question.')
  })

  test('should reach every field and Send with the keyboard', async ({ page }) => {
    await page.goto('/contact')

    await form(page).getByLabel('Name').focus()
    await page.keyboard.press('Tab')
    await expect(form(page).getByLabel('Email')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(form(page).getByLabel('Message')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(form(page).getByRole('link', { name: 'Privacy policy' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(form(page).getByRole('button', { name: 'Send' })).toBeFocused()
  })
})

test.describe('Show privacy text (PUB-F06-S10)', () => {
  test.use({ viewport: DESKTOP })

  test('should show the privacy notice near Send (AC01)', async ({ page }) => {
    await page.goto('/contact')
    const notice = form(page).getByText('We’ll only use your details', { exact: false })
    const send = form(page).getByRole('button', { name: 'Send' })

    await expect(notice).toBeVisible()
    const [noticeBox, sendBox] = [await notice.boundingBox(), await send.boundingBox()]
    expect(sendBox!.y).toBeGreaterThan(noticeBox!.y)
    expect(sendBox!.y - (noticeBox!.y + noticeBox!.height)).toBeLessThanOrEqual(40)
  })

  test('should link the notice to the privacy page (AC02)', async ({ page }) => {
    await page.goto('/contact')

    await expect(form(page).getByRole('link', { name: 'Privacy policy' })).toHaveAttribute(
      'href',
      PRIVACY_PATH,
    )
  })

  test('should not ask for a consent checkbox (AC03)', async ({ page }) => {
    await page.goto('/contact')

    await expect(form(page).getByRole('checkbox')).toHaveCount(0)
  })
})

test.describe('Navigate from Contact (PUB-F06-S13)', () => {
  test.use({ viewport: DESKTOP })

  for (const [label, path] of [
    ['Home', '/'],
    ['About', `/${ABOUT_SLUG}`],
    ['Services', '/services'],
    ['Blog', '/blog'],
  ] as const) {
    test(`should open ${label} from the main navigation (AC01)`, async ({ page }) => {
      await page.goto('/contact')

      await page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: label })
        .click()

      await expect(page).toHaveURL(new RegExp(`${path === '/' ? '/$' : `${path}$`}`))
    })
  }

  test('should mark Contact as the current page in the navigation', async ({ page }) => {
    await page.goto('/contact')

    await expect(
      page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Contact' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  test('should open Contact from a call to action on another page (AC02)', async ({ page }) => {
    await page.goto(`/${ABOUT_SLUG}`)

    await page.locator('section[data-block-type="cta"]').getByRole('link').click()

    await expect(page).toHaveURL(/\/contact$/)
    await expect(form(page)).toBeVisible()
  })

  test('should send no form data when the visitor leaves Contact (AC03)', async ({ page }) => {
    const sent: string[] = []
    page.on('request', (request) => {
      if (request.method() !== 'GET') sent.push(`${request.method()} ${request.url()}`)
    })
    await page.goto('/contact')
    await form(page).getByLabel('Name').fill('Alex Morgan')
    await form(page).getByLabel('Email').fill('alex@example.com')
    await form(page).getByLabel('Message').fill('Hello, I have a question.')

    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click()
    await expect(page).toHaveURL(/\/$/)

    expect(sent.filter((request) => request.includes('/api/contact'))).toEqual([])
  })

  test('should not put the typed values in the address when Send is clicked', async ({ page }) => {
    await page.goto('/contact')
    await form(page).getByLabel('Name').fill('Alex Morgan')
    await form(page).getByLabel('Email').fill('alex@example.com')
    // Too short, so the form stops here and no message is stored by this test.
    await form(page).getByLabel('Message').fill('Hi')

    await form(page).getByRole('button', { name: 'Send' }).click()

    await expect(page).toHaveURL(/\/contact$/)
  })
})
