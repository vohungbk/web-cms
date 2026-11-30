import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { HOME_SLUG } from '../../src/lib/home'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

// PUB-F01-S06 (Navigate from Home), S08 (Home metadata), S09 (Missing images) and S10 (Home states).
// Home is the CMS page with the slug "home" and it is the only page with that slug, so the specs
// run one after the other. Any Home page that already exists is moved aside and put back.
// The About, Services and Contact pages come with their own features, so the navigation checks
// stop at the address. S06-AC03 (click a post) is covered in public-home-sections.e2e.spec.ts, and
// S10-AC01 to AC03 (loading, empty section, error page) in the unit specs, because they depend on
// timing or on all content in the database.
test.describe.configure({ mode: 'serial' })

const tag = `e2e${randomBytes(3).toString('hex')}`
const DESKTOP = { width: 1280, height: 800 }
const MOBILE = { width: 375, height: 812 }

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

const HEADING = `${tag} Clear thinking`
const SUBHEADING = `${tag} Expert advice`
const IMAGE_ALT = `${tag} team around a table`
const SEO_TITLE = `${tag} Own home title`
const SEO_DESCRIPTION = `${tag} Own home description`

let admin: TestAdmin
let homeId: number | string
let movedHomeId: number | string | undefined

const hero = (image?: number | string) => ({
  blockType: 'hero',
  heading: HEADING,
  subheading: SUBHEADING,
  ...(image ? { image } : {}),
  buttonLabel: 'Contact us',
  buttonLink: '/contact',
})

// Edits go through the running server, so its cache is refreshed the way an administrator's save does.
async function saveAsAdmin(page: Page, data: Record<string, unknown>) {
  const login = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(login).toBeOK()
  const response = await page.request.patch(`/api/pages/${homeId}`, { data })
  expect(response).toBeOK()
}

test.beforeAll(async ({ playwright }) => {
  admin = await createTestAdmin()
  const payload = await getPayload({ config })

  const existing = await payload.find({
    collection: 'pages',
    where: { slug: { equals: HOME_SLUG } },
    draft: true,
    limit: 1,
    depth: 0,
  })
  if (existing.docs[0]) {
    movedHomeId = existing.docs[0].id
    await payload.update({
      collection: 'pages',
      id: existing.docs[0].id,
      data: { slug: `${tag}-moved-home` },
      draft: true,
    })
  }

  const image = await payload.create({
    collection: 'media',
    data: { alt: IMAGE_ALT },
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-home.png`, size: PNG.length },
  })
  await payload.create({
    collection: 'services',
    data: {
      title: `${tag} first`,
      slug: `${tag}-first`,
      summary: `${tag} summary`,
      sortOrder: -999999,
      isFeatured: true,
    },
  })
  const home = await payload.create({
    collection: 'pages',
    data: {
      title: `${tag} Home`,
      slug: HOME_SLUG,
      _status: 'published',
      seo: { title: SEO_TITLE, description: SEO_DESCRIPTION },
      layout: [
        hero(image.id),
        { blockType: 'servicesList', mode: 'featured', heading: `${tag} How we help` },
      ] as never,
    },
  })
  homeId = home.id

  // The seed above runs outside the server, so it cannot refresh the cached "/". Saving the page
  // through the site does, the way an administrator's save does.
  const api = await playwright.request.newContext({ baseURL: test.info().project.use.baseURL })
  const login = await api.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(login).toBeOK()
  expect(await api.patch(`/api/pages/${home.id}`, { data: { _status: 'published' } })).toBeOK()
  await api.dispose()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({
    collection: 'pages',
    where: { or: [{ slug: { like: tag } }, { title: { like: tag } }] },
  })
  if (movedHomeId) {
    await payload.update({
      collection: 'pages',
      id: movedHomeId,
      data: { slug: HOME_SLUG },
      draft: true,
    })
  }
  await Promise.all([
    payload.delete({ collection: 'media', where: { filename: { like: tag } } }),
    payload.delete({ collection: 'services', where: { slug: { like: tag } } }),
    admin?.remove(),
  ])
})

const heroSection = (page: Page) => page.locator('section[data-block-type="hero"]')
const meta = (page: Page, selector: string) => page.locator(`head ${selector}`)

test.describe('Navigate from Home (PUB-F01-S06)', () => {
  const ITEMS = [
    { name: 'About', path: /\/about$/ },
    { name: 'Services', path: /\/services$/ },
    { name: 'Blog', path: /\/blog$/ },
    { name: 'Contact', path: /\/contact$/ },
  ]

  test.describe('desktop', () => {
    test.use({ viewport: DESKTOP })

    for (const { name, path } of ITEMS) {
      test(`should open the ${name} address from the main navigation (AC01)`, async ({ page }) => {
        await page.goto('/')

        await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click()

        await expect(page).toHaveURL(path)
      })
    }

    test('should show the Blog page when the visitor clicks Blog (AC01)', async ({ page }) => {
      await page.goto('/')

      await page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: 'Blog' })
        .click()

      await expect(
        page.getByRole('heading', { level: 1, name: 'A fresh perspective on business.' }),
      ).toBeVisible()
    })

    test('should open the Services page when the visitor clicks a featured service (AC02)', async ({
      page,
    }) => {
      await page.goto('/')
      const section = page.locator('section[data-block-type="servicesList"]')
      await expect(section, 'Home should show the featured services section').toHaveCount(1)

      await section
        .locator('li', { hasText: `${tag} first` })
        .getByRole('link', { name: /Explore service/ })
        .click()

      await expect(page).toHaveURL(/\/services$/)
    })

    test('should need no action when the visitor stays on Home (AC04)', async ({ page }) => {
      await page.goto('/')
      await expect(heroSection(page)).toBeVisible()
      await page.waitForTimeout(1000)

      await expect(page).toHaveURL(/\/$/)
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(page.getByRole('heading', { level: 1, name: HEADING })).toBeVisible()
    })
  })

  test.describe('mobile', () => {
    test.use({ viewport: MOBILE })

    for (const { name, path } of ITEMS) {
      test(`should open the ${name} address from the menu drawer (AC01)`, async ({ page }) => {
        await page.goto('/')
        await page.getByRole('button', { name: 'Open menu' }).click()

        await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name }).click()

        await expect(page).toHaveURL(path)
      })
    }
  })
})

test.describe('Home metadata (PUB-F01-S08)', () => {
  test.use({ viewport: DESKTOP })

  test('should render the title, description and social data set in the CMS (AC01, AC02)', async ({
    page,
  }) => {
    await page.goto('/')

    await expect(page).toHaveTitle(SEO_TITLE)
    await expect(meta(page, 'meta[name="description"]')).toHaveAttribute('content', SEO_DESCRIPTION)
    await expect(meta(page, 'meta[property="og:title"]')).toHaveAttribute('content', SEO_TITLE)
    await expect(meta(page, 'meta[property="og:description"]')).toHaveAttribute(
      'content',
      SEO_DESCRIPTION,
    )
  })

  test('should use the defaults when no SEO values are set (AC03)', async ({ page }) => {
    await saveAsAdmin(page, { seo: { title: null, description: null, image: null } })
    const payload = await getPayload({ config })
    const settings = await payload.findGlobal({ slug: 'siteSettings', depth: 0 })
    const expectedTitle = settings.defaultSeoTitle?.trim() || settings.siteName || 'Web CMS'

    await page.goto('/')

    await expect(page).toHaveTitle(expectedTitle)
    await expect(meta(page, 'meta[property="og:title"]')).toHaveAttribute('content', expectedTitle)
    const defaultDescription = settings.defaultSeoDescription?.trim()
    if (defaultDescription) {
      await expect(meta(page, 'meta[name="description"]')).toHaveAttribute(
        'content',
        defaultDescription,
      )
    } else {
      await expect(meta(page, 'meta[name="description"]')).toHaveCount(0)
    }
  })
})

test.describe('Missing images (PUB-F01-S09)', () => {
  test.use({ viewport: DESKTOP })

  const imageBox = (page: Page) =>
    page.evaluate(() => {
      const img = document.querySelector('section[data-block-type="hero"] img')!
      const box = img.parentElement!.getBoundingClientRect()
      const hero = document
        .querySelector('section[data-block-type="hero"]')!
        .getBoundingClientRect()
      return {
        width: Math.round(box.width),
        height: Math.round(box.height),
        hero: Math.round(hero.height),
      }
    })

  test('should keep the layout and the alt text when an image fails to load (AC01, AC02)', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(heroSection(page).getByRole('img', { name: IMAGE_ALT })).toBeAttached()
    const before = await imageBox(page)

    await page.route('**/_next/image**', (route) => route.abort())
    await page.reload()
    const image = heroSection(page).locator('img')
    await expect(image).toBeAttached()
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth === 0))
      .toBe(true)

    expect(await imageBox(page)).toEqual(before)
    await expect(image).toHaveAttribute('alt', IMAGE_ALT)
    await expect(page.getByRole('heading', { level: 1, name: HEADING })).toBeVisible()
  })

  test('should draw no image and keep the text when the hero has no image (AC03, AC04)', async ({
    page,
  }) => {
    await saveAsAdmin(page, { layout: [hero()], _status: 'published' })

    await page.goto('/')

    await expect(heroSection(page).locator('img')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1, name: HEADING })).toBeVisible()
    await expect(heroSection(page).getByText(SUBHEADING)).toBeVisible()
    await expect(heroSection(page).getByRole('link', { name: 'Contact us' })).toBeVisible()
  })
})

test.describe('Home states (PUB-F01-S10)', () => {
  test.use({ viewport: DESKTOP })

  test('should show the Success state without a stack trace (AC04, AC05)', async ({ page }) => {
    const response = await page.goto('/')

    expect(response?.status()).toBe(200)
    await expect(page.getByRole('main')).toBeVisible()
    await expect(page.getByRole('status')).toHaveCount(0)
    const text = await page.locator('body').innerText()
    expect(text).not.toMatch(/Something didn’t go as planned|Unhandled|\sat\s.+:\d+:\d+/)
  })
})
