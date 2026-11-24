import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { HOME_SLUG } from '../../src/lib/home'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { content, paragraph } from './helpers/posts'

// PUB-F01-S01 (Hero), S02 (Introduction) and S05 (Call to action) on the Home page.
// Home is the CMS page with the slug "home" and it is the only page with that slug, so the specs
// run one after the other. Any Home page that already exists is moved aside and put back.
test.describe.configure({ mode: 'serial' })

let admin: TestAdmin
let homeId: number | string
let imageId: number | string
let movedHomeId: number | string | undefined
const tag = `e2e${randomBytes(3).toString('hex')}`

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

const DESKTOP = { width: 1280, height: 800 }
const TABLET = { width: 768, height: 1024 }
const MOBILE = { width: 375, height: 812 }

const HEADING = `${tag} Clear thinking`
const SUBHEADING = `${tag} Expert advice with a personal approach`
const INTRO = `${tag} Good advice starts with listening`
const IMAGE_ALT = `${tag} team around a table`

const hero = (image: number | string, extra: Record<string, unknown> = {}) => ({
  blockType: 'hero',
  heading: HEADING,
  subheading: SUBHEADING,
  image,
  buttonLabel: 'Contact us',
  buttonLink: '/contact',
  ...extra,
})
const intro = () => ({ blockType: 'richText', content: content(paragraph(INTRO)) })

async function seedImage() {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'media',
    data: { alt: IMAGE_ALT },
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-home.png`, size: PNG.length },
  })
}

// Edits go through the running server, so its cache is refreshed the way an administrator's save does.
async function saveAsAdmin(page: Page, data: Record<string, unknown>) {
  const login = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(login).toBeOK()
  const response = await page.request.patch(`/api/pages/${homeId}`, { data })
  expect(response).toBeOK()
}

test.beforeAll(async () => {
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

  const image = await seedImage()
  imageId = image.id
  const home = await payload.create({
    collection: 'pages',
    data: {
      title: `${tag} Home`,
      slug: HOME_SLUG,
      _status: 'published',
      layout: [hero(image.id), intro()] as never,
    },
  })
  homeId = home.id
  // A newer draft of the same page. Visitors must keep seeing the published version.
  await payload.update({
    collection: 'pages',
    id: home.id,
    draft: true,
    data: { layout: [{ blockType: 'hero', heading: `${tag} Draft heading` }] as never },
  })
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
    admin?.remove(),
  ])
})

const section = (page: Page, type: string) => page.locator(`section[data-block-type="${type}"]`)

test.describe('Hero (PUB-F01-S01)', () => {
  test.use({ viewport: DESKTOP })

  test('should show the hero first when the Home page is published (AC01)', async ({ page }) => {
    await page.goto('/')

    await expect(page.locator('main > *').first()).toHaveAttribute('data-block-type', 'hero')
    await expect(page.getByRole('heading', { level: 1, name: HEADING })).toBeVisible()
  })

  test('should not show the draft version of the Home page (AC01)', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByText(`${tag} Draft heading`)).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  })

  test('should show the heading, text, image and button set in the CMS (AC02)', async ({
    page,
  }) => {
    await page.goto('/')
    const hero = section(page, 'hero')

    await expect(hero.getByRole('heading', { name: HEADING })).toBeVisible()
    await expect(hero.getByText(SUBHEADING)).toBeVisible()
    await expect(hero.getByRole('img', { name: IMAGE_ALT })).toBeAttached()
    await expect(hero.getByRole('link', { name: 'Contact us' })).toBeVisible()
  })

  test('should load the Success state with the site header and the hero (AC03)', async ({
    page,
  }) => {
    const response = await page.goto('/')

    expect(response?.status()).toBe(200)
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('main')).toBeVisible()
    await expect(page.getByRole('status')).toHaveCount(0)
  })

  test('should serve Home at the site root and show not found at /home (R7)', async ({ page }) => {
    const response = await page.goto('/home')

    expect(response?.status()).toBe(404)
  })
})

test.describe('Introduction (PUB-F01-S02)', () => {
  test.use({ viewport: DESKTOP })

  test('should show the introduction below the hero (AC01)', async ({ page }) => {
    await page.goto('/')

    const heroBox = await section(page, 'hero').boundingBox()
    const introBox = await section(page, 'richText').boundingBox()
    expect(introBox!.y).toBeGreaterThanOrEqual(heroBox!.y + heroBox!.height - 1)
  })

  test('should show the introduction text from the CMS (AC02)', async ({ page }) => {
    await page.goto('/')

    await expect(section(page, 'richText').getByText(INTRO)).toBeVisible()
  })
})

test.describe('Call to action (PUB-F01-S05)', () => {
  test.use({ viewport: DESKTOP })

  test('should show the call to action button when it is configured (AC01)', async ({ page }) => {
    await page.goto('/')

    await expect(section(page, 'hero').getByRole('link', { name: 'Contact us' })).toBeVisible()
  })

  test('should open the configured destination when the visitor clicks it (AC02, AC04)', async ({
    page,
  }) => {
    await page.goto('/')

    await section(page, 'hero').getByRole('link', { name: 'Contact us' }).click()

    // The Contact page itself comes with its own feature, so only the address is checked.
    await expect(page).toHaveURL(/\/contact$/)
  })

  test('should use Contact us and the Contact page as the default of a new hero (AC03)', async () => {
    const payload = await getPayload({ config })
    const page = await payload.create({
      collection: 'pages',
      data: {
        title: `${tag} Defaults`,
        slug: `${tag}-defaults`,
        _status: 'published',
        layout: [{ blockType: 'hero', heading: `${tag} Default hero` }] as never,
      },
    })

    expect(page.layout?.[0]).toMatchObject({ buttonLabel: 'Contact us', buttonLink: '/contact' })
  })
})

test.describe('Home design (PUB-F01 Figma Home)', () => {
  const sizes = (page: Page) =>
    page.evaluate(() => {
      const box = (element: Element) => {
        const rect = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return {
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          fontSize: style.fontSize,
          lineHeight: style.lineHeight,
          paddingTop: style.paddingTop,
          paddingLeft: style.paddingLeft,
        }
      }
      const find = (selector: string) => document.querySelector(selector)!
      const hero = 'section[data-block-type="hero"]'
      return {
        h1: box(find(`${hero} h1`)),
        imageBox: box(find(`${hero} img`).parentElement!),
        hero: box(find(hero)),
        intro: box(find('section[data-block-type="richText"]')),
        button: box(find(`${hero} a`)),
      }
    })

  test('should match the Figma desktop numbers at 1280 px', async ({ page }) => {
    await page.setViewportSize(DESKTOP)
    await page.goto('/')
    const found = await sizes(page)

    expect(found.h1).toMatchObject({ fontSize: '56px', lineHeight: '62px' })
    expect(found.hero).toMatchObject({ paddingTop: '64px', paddingLeft: '40px' })
    expect(found.imageBox).toMatchObject({ width: 588, height: 464 })
    expect(found.button.height).toBe(48)
    expect(found.intro).toMatchObject({ paddingTop: '48px', paddingLeft: '40px' })
  })

  test('should match the Figma tablet numbers at 768 px', async ({ page }) => {
    await page.setViewportSize(TABLET)
    await page.goto('/')
    const found = await sizes(page)

    expect(found.h1).toMatchObject({ fontSize: '44px', lineHeight: '51px' })
    expect(found.hero).toMatchObject({ paddingTop: '64px', paddingLeft: '24px' })
    expect(found.imageBox).toMatchObject({ width: 720, height: 405 })
    expect(found.intro).toMatchObject({ paddingTop: '64px', paddingLeft: '24px' })
  })

  test('should match the Figma mobile numbers at 375 px', async ({ page }) => {
    await page.setViewportSize(MOBILE)
    await page.goto('/')
    const found = await sizes(page)

    expect(found.h1).toMatchObject({ fontSize: '36px', lineHeight: '40px' })
    expect(found.hero).toMatchObject({ paddingTop: '48px', paddingLeft: '16px' })
    expect(found.imageBox).toMatchObject({ width: 343, height: 193 })
    expect(found.intro).toMatchObject({ paddingTop: '48px', paddingLeft: '16px' })
  })
})

test.describe('Home without content (PUB-F01 S02-AC03, E3)', () => {
  test.use({ viewport: DESKTOP })

  test('should draw no introduction area when there is no introduction content (S02 AC03)', async ({
    page,
  }) => {
    await saveAsAdmin(page, { layout: [hero(imageId)], _status: 'published' })

    await page.goto('/')

    await expect(section(page, 'hero')).toBeVisible()
    await expect(section(page, 'richText')).toHaveCount(0)
    await expect(page.locator('section.bg-surface-50')).toHaveCount(0)
  })

  test('should show a safe page, not an error, when the Home page is unpublished (E3)', async ({
    page,
  }) => {
    await saveAsAdmin(page, { _status: 'draft' })

    const response = await page.goto('/')

    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: 'Web CMS' })).toBeVisible()
    await expect(page.getByText(HEADING)).toHaveCount(0)
  })
})
