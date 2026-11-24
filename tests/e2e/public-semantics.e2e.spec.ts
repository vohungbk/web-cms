import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { pageOverflow } from './helpers/layout'
import { content, createPost, heading, paragraph } from './helpers/posts'

// PUB-F10-S05 (landmarks, headings, lists and buttons), S07 (image alt text), S08 (reduced motion)
// and S10 (text zoom). The contact form does not exist yet, so S10-AC02 (labels and fields stay
// usable when text is enlarged) is covered for FormField in tests/unit/text-zoom.spec.ts.
const tag = `e2e${randomBytes(3).toString('hex')}`
const pageSlug = `${tag}-semantic`
const postSlug = `${tag}-post`
const MOBILE = { width: 375, height: 812 }
const DESKTOP = { width: 1280, height: 800 }

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

test.beforeAll(async () => {
  const payload = await getPayload({ config })
  const seedMedia = (name: string, alt: string) =>
    payload.create({
      collection: 'media',
      data: { alt },
      file: { data: PNG, mimetype: 'image/png', name: `${tag}-${name}.png`, size: PNG.length },
    })
  const hero = await seedMedia('hero', `${tag} hero alt`)
  const side = await seedMedia('side', `${tag} side alt`)
  await payload.create({
    collection: 'services',
    data: {
      title: `${tag} Design`,
      slug: `${tag}-design`,
      summary: `${tag} summary`,
      sortOrder: 0,
      image: hero.id,
    },
  })
  await payload.create({
    collection: 'pages',
    data: {
      title: `${tag} Semantic page`,
      slug: pageSlug,
      _status: 'published',
      layout: [
        {
          blockType: 'hero',
          heading: `${tag} Hero`,
          image: hero.id,
          buttonLabel: 'Contact us',
          buttonLink: '/contact',
        },
        // A saved H1 must not become a second h1 of the page.
        {
          blockType: 'richText',
          content: content(
            heading('h1', `${tag} Old title`),
            heading('h3', `${tag} Detail`),
            paragraph(`${tag} text`),
          ),
        },
        // No block heading: the service titles must not jump from h1 to h3.
        { blockType: 'servicesList', mode: 'all' },
        {
          blockType: 'imageWithText',
          image: side.id,
          heading: `${tag} About`,
          text: `${tag} story`,
          imagePosition: 'left',
        },
      ],
    } as never,
  })
  await createPost(tag, postSlug, 'published')
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { like: tag } } })
  await payload.delete({ collection: 'services', where: { slug: { like: tag } } })
  await Promise.all([
    payload.delete({ collection: 'media', where: { filename: { like: tag } } }),
    payload.delete({ collection: 'posts', where: { slug: { like: tag } } }),
  ])
})

const PATHS = ['/', '/blog', `/${pageSlug}`, `/blog/${postSlug}`]

const headingLevels = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('main h1, main h2, main h3, main h4, main h5, main h6')].map(
      (h) => Number(h.tagName[1]),
    ),
  )

test.describe('semantic markup (PUB-F10-S05)', () => {
  test.use({ viewport: DESKTOP })

  for (const path of PATHS) {
    test(`should have one banner, one navigation, one main and at most one footer on ${path.replace(tag, 'tag')} (AC01)`, async ({
      page,
    }) => {
      await page.goto(path)

      await expect(page.getByRole('banner')).toHaveCount(1)
      await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(1)
      await expect(page.getByRole('main')).toHaveCount(1)
      expect(await page.getByRole('contentinfo').count()).toBeLessThanOrEqual(1)
    })

    test(`should have one h1 and no skipped heading level on ${path.replace(tag, 'tag')} (AC02)`, async ({
      page,
    }) => {
      await page.goto(path)
      const levels = await headingLevels(page)

      expect(levels.filter((level) => level === 1)).toHaveLength(1)
      expect(levels[0]).toBe(1)
      levels.slice(1).forEach((level, index) => {
        expect(level, `h${level} after h${levels[index]}`).toBeLessThanOrEqual(levels[index] + 1)
      })
    })
  }

  test('should show a saved H1 of the content as h2 and the services under h2 (AC02)', async ({
    page,
  }) => {
    await page.goto(`/${pageSlug}`)

    await expect(page.getByRole('heading', { level: 2, name: `${tag} Old title` })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: `${tag} Design` })).toBeVisible()
  })

  test('should use lists for groups of items and real buttons for actions (AC03)', async ({
    page,
  }) => {
    await page.goto(`/${pageSlug}`)

    expect(
      await page.evaluate(() =>
        [...document.querySelectorAll('ul, ol')].every((list) =>
          [...list.children].every((child) => child.tagName === 'LI'),
        ),
      ),
    ).toBe(true)
    await expect(page.locator('nav[aria-label="Main"] ul > li')).toHaveCount(5)
    await expect(page.locator('[role="button"]')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/contact')
  })
})

test.describe('image alt text (PUB-F10-S07)', () => {
  test.use({ viewport: DESKTOP })

  test('should output the alt text saved in the CMS for informative images (AC01, AC03)', async ({
    page,
  }) => {
    await page.goto(`/${pageSlug}`)

    await expect(page.locator('section[data-block-type="hero"] img')).toHaveAttribute(
      'alt',
      `${tag} hero alt`,
    )
    await expect(page.locator('section[data-block-type="imageWithText"] img')).toHaveAttribute(
      'alt',
      `${tag} side alt`,
    )
  })

  test('should leave the alt text of a decorative service icon empty (AC02)', async ({ page }) => {
    await page.goto(`/${pageSlug}`)
    const icon = page.locator('li', { hasText: `${tag} Design` }).locator('img')

    await expect(icon).toHaveAttribute('alt', '')
  })
})

test.describe('reduced motion (PUB-F10-S08)', () => {
  test.use({ viewport: MOBILE })

  const panelDuration = (page: Page) =>
    page
      .getByTestId('menu-panel')
      .evaluate((node) => parseFloat(getComputedStyle(node).animationDuration))

  test('should not play the drawer animation when reduced motion is preferred (AC01)', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.getByRole('button', { name: 'Open menu' }).click()

    expect(await panelDuration(page)).toBeLessThan(0.001)
  })

  test('should play the drawer animation when reduced motion is not preferred (AC02)', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await page.getByRole('button', { name: 'Open menu' }).click()

    expect(await panelDuration(page)).toBeGreaterThan(0.1)
  })

  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`should show the content and the menu items with ${reducedMotion} (AC03)`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion })
      await page.goto(`/${pageSlug}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

      await page.getByRole('button', { name: 'Open menu' }).click()
      await expect(
        page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'Blog' }),
      ).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
    })
  }
})

test.describe('text zoom (PUB-F10-S10)', () => {
  const enlarge = (page: Page) =>
    page.addStyleTag({ content: 'html { font-size: 200% !important }' })
  const h1Size = (page: Page) =>
    page
      .getByRole('heading', { level: 1 })
      .evaluate((node) => parseFloat(getComputedStyle(node).fontSize))
  for (const viewport of [MOBILE, DESKTOP]) {
    test(`should grow the text and keep the layout at ${viewport.width} px when the visitor enlarges text (AC01)`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)
      for (const path of ['/', `/${pageSlug}`, '/blog']) {
        await page.goto(path)
        const before = await h1Size(page)
        await enlarge(page)

        expect(await h1Size(page)).toBeCloseTo(before * 2, 0)
        expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
      }
    })
  }

  test('should keep every menu item reachable when zoom leaves a very small screen (AC03)', async ({
    page,
  }) => {
    // 400 percent zoom of a 1280 x 1024 window.
    await page.setViewportSize({ width: 320, height: 256 })
    await page.goto(`/${pageSlug}`)
    await page.getByRole('button', { name: 'Open menu' }).click()
    const panel = page.getByTestId('menu-panel')
    const last = page.getByRole('dialog').getByRole('link', { name: 'Contact' })

    await last.scrollIntoViewIfNeeded()
    const box = await last.boundingBox()

    expect(await panel.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(true)
    expect(box!.y + box!.height).toBeLessThanOrEqual(256)
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  })
})
