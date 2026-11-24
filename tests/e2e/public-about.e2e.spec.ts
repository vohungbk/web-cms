import { randomBytes } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { ABOUT_SLUG } from '../../src/lib/about'
import { pageOverflow } from './helpers/layout'
import { content, paragraph } from './helpers/posts'

// PUB-F02-S01 (Story and mission), S02 (Team or profile) and S04 (Restrict to published).
// About is the CMS page with the slug "about" and it is the only page with that slug, so the specs
// run one after the other. Any About page that already exists is moved aside and put back.
test.describe.configure({ mode: 'serial' })

const tag = `e2e${randomBytes(3).toString('hex')}`
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

const DESKTOP = { width: 1280, height: 800 }
const TABLET = { width: 768, height: 1024 }
const MOBILE = { width: 375, height: 812 }

let movedAboutId: number | string | undefined
let mediaId: number | string

const ALT = `${tag} alt text`

async function seedMedia(name: string) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'media',
    data: { alt: ALT },
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-${name}.png`, size: PNG.length },
  })
}

const image = (heading: string, position: 'left' | 'right' = 'left') => ({
  blockType: 'imageWithText',
  image: mediaId,
  heading: `${tag} ${heading}`,
  text: `${tag} text of ${heading}`,
  imagePosition: position,
})
const hero = { blockType: 'hero', heading: `${tag} Shared ambition`, subheading: `${tag} intro` }
const mission = { blockType: 'richText', content: content(paragraph(`${tag} mission text`)) }

// Replaces the About page. `layout` null means the page does not exist at all.
async function setAbout(layout: unknown[] | null, status: 'draft' | 'published' = 'published') {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { equals: ABOUT_SLUG } } })
  if (!layout) return
  await payload.create({
    collection: 'pages',
    data: { title: `${tag} About`, slug: ABOUT_SLUG, _status: status, layout: layout as never },
  })
}

test.beforeAll(async () => {
  const payload = await getPayload({ config })
  const existing = await payload.find({
    collection: 'pages',
    where: { slug: { equals: ABOUT_SLUG } },
    draft: true,
    limit: 1,
    depth: 0,
  })
  if (existing.docs[0]) {
    movedAboutId = existing.docs[0].id
    await payload.update({
      collection: 'pages',
      id: existing.docs[0].id,
      data: { slug: `${tag}-moved-about` },
      draft: true,
    })
  }
  mediaId = (await seedMedia('about')).id
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({
    collection: 'pages',
    where: { or: [{ slug: { equals: ABOUT_SLUG } }, { slug: { like: tag } }] },
  })
  await payload.delete({ collection: 'media', where: { filename: { like: tag } } })
  if (movedAboutId) {
    await payload.update({
      collection: 'pages',
      id: movedAboutId,
      data: { slug: ABOUT_SLUG },
      draft: true,
    })
  }
})

test.describe('Story and mission (PUB-F02-S01)', () => {
  test.use({ viewport: DESKTOP })

  test('should show the business story, the mission and the page heading (AC01, AC02, AC04)', async ({
    page,
  }) => {
    await setAbout([hero, image('Our story'), mission])

    await page.goto(`/${ABOUT_SLUG}`)

    await expect(
      page.getByRole('heading', { level: 1, name: `${tag} Shared ambition` }),
    ).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: `${tag} Our story` })).toBeVisible()
    await expect(page.getByText(`${tag} text of Our story`)).toBeVisible()
    await expect(page.getByText(`${tag} mission text`)).toBeVisible()
  })

  test('should keep the layout and show the alt text when an image is broken (AC03)', async ({
    page,
  }) => {
    await setAbout([hero, image('Our story'), mission])
    await page.route('**/_next/image**', (route) => route.abort())

    await page.goto(`/${ABOUT_SLUG}`)

    await expect(page.getByText(`${tag} text of Our story`)).toBeVisible()
    await expect(page.locator('section[data-block-type="imageWithText"] img')).toHaveAttribute(
      'alt',
      ALT,
    )
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  })

  for (const [name, size] of [
    ['mobile', MOBILE],
    ['tablet', TABLET],
    ['desktop', DESKTOP],
  ] as const) {
    test(`should not scroll sideways on ${name} (AC03)`, async ({ page }) => {
      await setAbout([hero, image('Our story'), mission, image('Alex'), image('Jamie')])
      await page.setViewportSize(size)

      await page.goto(`/${ABOUT_SLUG}`)

      await expect(page.getByText(`${tag} text of Jamie`)).toBeVisible()
      expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
    })
  }
})

test.describe('Team or profile (PUB-F02-S02)', () => {
  test.use({ viewport: DESKTOP })

  test('should show the team section built from Image with text blocks (AC01, AC03, AC04)', async ({
    page,
  }) => {
    await setAbout([hero, image('Our story'), image('Alex'), image('Jamie'), mission])

    await page.goto(`/${ABOUT_SLUG}`)
    const team = page.locator('section[data-block-type="team"]')

    await expect(team.getByTestId('about-team-item')).toHaveCount(2)
    await expect(team.getByRole('heading', { level: 2, name: `${tag} Alex` })).toBeVisible()
    await expect(team.getByRole('heading', { level: 2, name: `${tag} Jamie` })).toBeVisible()
  })

  test('should hide the team section and keep the layout when there is no team content (AC02)', async ({
    page,
  }) => {
    await setAbout([hero, image('Our story'), mission])

    await page.goto(`/${ABOUT_SLUG}`)

    await expect(page.locator('section[data-block-type="team"]')).toHaveCount(0)
    await expect(page.getByText(`${tag} mission text`)).toBeVisible()
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  })
})

test.describe('Restrict to published (PUB-F02-S04)', () => {
  test('should open the page when About is published (AC03)', async ({ request }) => {
    await setAbout([hero])

    expect((await request.get(`/${ABOUT_SLUG}`)).status()).toBe(200)
  })

  for (const [name, layout, status] of [
    ['unpublished', [hero], 'draft'],
    ['missing', null, 'published'],
  ] as const) {
    test(`should show not found without a stack trace when About is ${name} (AC01, AC02, AC04)`, async ({
      page,
    }) => {
      await setAbout(layout as unknown[] | null, status)

      const response = await page.goto(`/${ABOUT_SLUG}`)
      const body = await page.content()

      expect(response?.status()).toBe(404)
      expect(body).not.toContain(`${tag} Shared ambition`)
      expect(body).not.toMatch(/node_modules|\sat\s.+\(.+:\d+:\d+\)/)
    })
  }
})
