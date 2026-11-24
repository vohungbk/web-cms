import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { content, createPost, paragraph } from './helpers/posts'

// PUB-F10-S01 (layout fits the viewport) and PUB-F10-S02 (navigation by touch).
const tag = `e2e${randomBytes(3).toString('hex')}`
const LONG_WORD = `${tag}${'x'.repeat(200)}`

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

// 375, 768, 1280 and 1440 are the checked widths (AC06); 320 and 2560 are the extremes (AC04).
const WIDTHS = [320, 375, 768, 1280, 1440, 2560]
const pageSlug = `${tag}-content`
const postSlug = `${tag}-post`

test.beforeAll(async () => {
  const payload = await getPayload({ config })
  const media = await payload.create({
    collection: 'media',
    data: { alt: `${tag} alt text` },
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-big.png`, size: PNG.length },
  })
  await payload.create({
    collection: 'pages',
    data: {
      title: `${tag} ${LONG_WORD}`,
      slug: pageSlug,
      _status: 'published',
      layout: [
        {
          blockType: 'hero',
          heading: LONG_WORD,
          subheading: LONG_WORD,
          image: media.id,
          buttonLabel: 'Contact us',
          buttonLink: '/contact',
        },
        { blockType: 'richText', content: content(paragraph(LONG_WORD)) },
        { blockType: 'cta', heading: LONG_WORD, buttonLabel: 'Talk to us', buttonLink: '/blog' },
      ],
    } as never,
  })
  await createPost(tag, postSlug, 'published', { title: LONG_WORD })
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { like: tag } } })
  await Promise.all([
    payload.delete({ collection: 'media', where: { filename: { like: tag } } }),
    payload.delete({ collection: 'posts', where: { slug: { like: tag } } }),
  ])
})

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test.describe('layout fits the viewport (PUB-F10-S01)', () => {
  for (const width of WIDTHS) {
    for (const path of ['/', '/blog', `/${pageSlug}`, `/blog/${postSlug}`]) {
      test(`should not scroll sideways at ${width} px on ${path.replace(tag, 'tag')} (AC01, AC02, AC04, AC05, AC06)`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 })

        await page.goto(path)

        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        expect(await overflow(page)).toBeLessThanOrEqual(0)
      })
    }
  }

  for (const width of [375, 768, 1280]) {
    test(`should keep every link and button at least 44 px high at ${width} px (AC03)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(`/${pageSlug}`)

      const heights = await page
        .locator('main a, main button, header a, header button')
        .evaluateAll((nodes) =>
          nodes
            .filter((node) => (node as HTMLElement).offsetParent !== null)
            .map((node) => node.getBoundingClientRect().height),
        )

      expect(heights.length).toBeGreaterThan(0)
      for (const height of heights) expect(height).toBeGreaterThanOrEqual(44)
    })
  }
})

test.describe('navigation by touch (PUB-F10-S02)', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true })

  test('should open the menu by tap and open the page of an item (AC01, AC04)', async ({
    page,
  }) => {
    await page.goto('/')
    const menu = page.getByRole('navigation', { name: 'Main' })
    await expect(menu.getByRole('link', { name: 'Blog' })).toBeHidden()

    await menu.getByRole('button', { name: 'Open menu' }).tap()
    const drawer = page.getByRole('dialog', { name: 'Menu' })
    await expect(drawer.getByRole('link')).toHaveText([
      'Home',
      'About',
      'Services',
      'Blog',
      'Contact',
    ])
    await drawer.getByRole('link', { name: 'Blog' }).tap()

    await expect(page).toHaveURL(/\/blog$/)
    await expect(drawer).toBeHidden()
    await expect(menu.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  test('should use every menu item without hover (AC02)', async ({ page }) => {
    await page.goto('/blog')
    const menu = page.getByRole('navigation', { name: 'Main' })

    // No hover step: a tap alone must reveal and activate the items.
    await menu.getByRole('button', { name: 'Open menu' }).tap()
    await menu.getByRole('link', { name: 'Home' }).tap()

    await expect(page).toHaveURL(/\/$/)
  })

  test('should size the menu button for a finger (AC03)', async ({ page }) => {
    await page.goto('/')

    const box = await page.getByRole('button', { name: 'Open menu' }).boundingBox()

    expect(box?.height).toBeGreaterThanOrEqual(44)
  })

  test('should keep the hamburger on tablet and show the five items in a row from 1024 px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Blog' })).toBeHidden()

    await page.setViewportSize({ width: 1280, height: 800 })

    await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden()
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText([
      'Home',
      'About',
      'Services',
      'Blog',
      'Contact',
    ])
  })
})
