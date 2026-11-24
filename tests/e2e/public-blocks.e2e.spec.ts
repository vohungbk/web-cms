import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { content, paragraph } from './helpers/posts'

// PUB-F08-S01 (Hero), S02 (Rich text), S03 (Image with text), S06 (CTA), S09 (block order),
// S10 (published pages only) and S11 (refresh after publish).
let admin: TestAdmin
// Unique per run, so the specs never clash with real content. Every slug and filename starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

const DESKTOP = { width: 1280, height: 800 }
const TABLET = { width: 768, height: 1024 }
const MOBILE = { width: 375, height: 812 }

test.beforeAll(async () => {
  admin = await createTestAdmin()
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  // Pages first: their blocks point at media.
  await payload.delete({ collection: 'pages', where: { slug: { like: tag } } })
  await Promise.all([
    payload.delete({ collection: 'media', where: { filename: { like: tag } } }),
    admin?.remove(),
  ])
})

async function seedMedia(name: string) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'media',
    data: { alt: `${tag} alt text` },
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-${name}.png`, size: PNG.length },
  })
}

async function createPage(
  slug: string,
  layout: unknown[],
  status: 'draft' | 'published' = 'published',
) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: { title: `${tag} ${slug}`, slug, _status: status, layout: layout as never },
  })
}

// Edits go through the running server, so its cache is refreshed the way an administrator's save does.
async function saveAsAdmin(page: Page, id: number | string, data: Record<string, unknown>) {
  const login = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(login).toBeOK()
  const response = await page.request.patch(`/api/pages/${id}`, { data })
  expect(response).toBeOK()
}

const hero = (heading: string, extra: Record<string, unknown> = {}) => ({
  blockType: 'hero',
  heading,
  ...extra,
})
const richText = (text: string) => ({ blockType: 'richText', content: content(paragraph(text)) })
const cta = (heading: string, extra: Record<string, unknown> = {}) => ({
  blockType: 'cta',
  heading,
  buttonLabel: `${heading} button`,
  buttonLink: '/contact',
  ...extra,
})

// A page with a Hero that has every part: subheading, image and button.
async function createFullHeroPage(name: string) {
  const slug = `${tag}-${name}`
  const media = await seedMedia(name)
  await createPage(slug, [
    hero(`${tag} Full`, {
      subheading: `${tag} sub`,
      image: media.id,
      buttonLabel: 'Contact us',
      buttonLink: '/contact',
    }),
  ])
  return slug
}

const heroPart = (page: Page, selector: string) =>
  page.locator(`section[data-block-type="hero"] ${selector}`)

async function heroBox(page: Page, selector: string) {
  const box = await heroPart(page, selector).boundingBox()
  if (!box) throw new Error(`${selector} is not visible`)
  return box
}

const blockTypes = (page: Page) =>
  page
    .locator('main section[data-block-type]')
    .evaluateAll((nodes) => nodes.map((node) => (node as HTMLElement).dataset.blockType))
const headings = (page: Page) =>
  page.locator('main section h2').evaluateAll((nodes) => nodes.map((node) => node.textContent))

test.describe('hero block (PUB-F08-S01)', () => {
  test('should show the hero in its position among other blocks (AC01)', async ({ page }) => {
    const slug = `${tag}-hero-position`
    await createPage(slug, [richText(`${tag} intro`), hero(`${tag} Hero`), cta(`${tag} Join`)])

    await page.goto(`/${slug}`)

    expect(await blockTypes(page)).toEqual(['richText', 'hero', 'cta'])
    await expect(page.getByRole('heading', { level: 2, name: `${tag} Hero` })).toBeVisible()
  })

  test('should show the heading, subheading, image and button (AC02)', async ({ page }) => {
    const slug = await createFullHeroPage('hero-full')

    await page.goto(`/${slug}`)
    const block = page.locator('section[data-block-type="hero"]')

    await expect(block.getByRole('heading', { name: `${tag} Full` })).toBeVisible()
    await expect(block.getByText(`${tag} sub`)).toBeVisible()
    await expect(block.getByRole('img', { name: `${tag} alt text` })).toBeVisible()
    await expect(block.getByRole('link', { name: 'Contact us' })).toHaveAttribute(
      'href',
      '/contact',
    )
  })

  test('should show only the heading when the optional parts are empty (AC02)', async ({
    page,
  }) => {
    const slug = `${tag}-hero-min`
    await createPage(slug, [hero(`${tag} Only heading`)])

    await page.goto(`/${slug}`)
    const block = page.locator('section[data-block-type="hero"]')

    await expect(block.getByRole('heading', { name: `${tag} Only heading` })).toBeVisible()
    await expect(block.locator('img')).toHaveCount(0)
    await expect(block.locator('a')).toHaveCount(0)
  })

  test('should put the image beside the text on desktop (AC03)', async ({ page }) => {
    const slug = await createFullHeroPage('hero-desktop')
    await page.setViewportSize(DESKTOP)

    await page.goto(`/${slug}`)

    expect((await heroBox(page, 'h2')).x).toBeLessThan((await heroBox(page, 'img')).x)
    await expect(heroPart(page, 'h2')).toHaveCSS('font-size', '44px')
    expect((await heroBox(page, 'a')).height).toBeGreaterThanOrEqual(44)
    // primary-600 is #1f4fd8 in globals.css.
    await expect(heroPart(page, 'a')).toHaveCSS('background-color', 'rgb(31, 79, 216)')
  })

  for (const [name, viewport] of [
    ['tablet', TABLET],
    ['mobile', MOBILE],
  ] as const) {
    test(`should put the image under the text on ${name} (AC03)`, async ({ page }) => {
      const slug = await createFullHeroPage(`hero-${name}`)
      await page.setViewportSize(viewport)

      await page.goto(`/${slug}`)

      expect((await heroBox(page, 'img')).y).toBeGreaterThan((await heroBox(page, 'a')).y)
      await expect(heroPart(page, 'h2')).toHaveCSS('font-size', '32px')
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  }
})

test.describe('rich text block (PUB-F08-S02)', () => {
  test('should keep headings and lists (AC01, AC02)', async ({ page }) => {
    const slug = `${tag}-rich`
    const node = (type: string, extra: Record<string, unknown>) => ({
      type,
      version: 1,
      format: '',
      indent: 0,
      direction: 'ltr',
      ...extra,
    })
    const textNode = (text: string) => ({
      type: 'text',
      version: 1,
      text,
      format: 0,
      mode: 'normal',
      style: '',
    })
    const rich = {
      root: {
        type: 'root',
        version: 1,
        format: '',
        indent: 0,
        direction: 'ltr',
        children: [
          node('heading', { tag: 'h3', children: [textNode(`${tag} Title`)] }),
          node('list', {
            tag: 'ul',
            listType: 'bullet',
            start: 1,
            children: [
              node('listitem', { value: 1, children: [textNode(`${tag} one`)] }),
              node('listitem', { value: 2, children: [textNode(`${tag} two`)] }),
            ],
          }),
        ],
      },
    }
    await createPage(slug, [{ blockType: 'richText', content: rich }])

    await page.goto(`/${slug}`)
    const block = page.locator('section[data-block-type="richText"]')

    await expect(block.getByRole('heading', { level: 3, name: `${tag} Title` })).toBeVisible()
    await expect(block.getByRole('listitem')).toHaveText([`${tag} one`, `${tag} two`])
  })

  test('should leave no blank area for an empty block (AC03)', async ({ page }) => {
    const slug = `${tag}-rich-empty`
    await createPage(slug, [
      { blockType: 'richText', content: content(paragraph()) },
      cta(`${tag} After`),
    ])

    await page.goto(`/${slug}`)

    expect(await blockTypes(page)).toEqual(['cta'])
  })
})

test.describe('image with text block (PUB-F08-S03)', () => {
  const block = (image: unknown, text: string) => ({
    blockType: 'imageWithText',
    image,
    heading: `${tag} About`,
    text,
    imagePosition: 'left',
  })

  test('should show the image with its alt text and the text (AC01, AC02)', async ({ page }) => {
    const slug = `${tag}-iwt`
    const media = await seedMedia('iwt')
    await createPage(slug, [block(media.id, `${tag} our story`)])

    await page.goto(`/${slug}`)
    const section = page.locator('section[data-block-type="imageWithText"]')

    await expect(section.getByRole('img', { name: `${tag} alt text` })).toBeVisible()
    await expect(section.getByText(`${tag} our story`)).toBeVisible()
  })

  test('should still show the text when the image is missing (AC03)', async ({ page }) => {
    const slug = `${tag}-iwt-gone`
    const media = await seedMedia('iwt-gone')
    await createPage(slug, [block(media.id, `${tag} still here`)])
    const payload = await getPayload({ config })
    await payload.update({
      collection: 'pages',
      where: { slug: { equals: slug } },
      data: { layout: [block(null, `${tag} still here`)] as never },
    })

    await page.goto(`/${slug}`)
    const section = page.locator('section[data-block-type="imageWithText"]')

    await expect(section.getByText(`${tag} still here`)).toBeVisible()
    await expect(section.locator('img')).toHaveCount(0)
  })
})

test.describe('call to action block (PUB-F08-S06)', () => {
  test('should show the label and open the destination on click (AC01, AC02, AC03)', async ({
    page,
  }) => {
    const slug = `${tag}-cta`
    await createPage(slug, [
      cta(`${tag} Join`, { buttonLabel: 'Talk to us', buttonLink: '/about' }),
    ])

    await page.goto(`/${slug}`)
    const section = page.locator('section[data-block-type="cta"]')
    await expect(section.getByRole('heading', { name: `${tag} Join` })).toBeVisible()
    await section.getByRole('link', { name: 'Talk to us' }).click()

    await expect(page).toHaveURL(/\/about$/)
  })
})

test.describe('block order (PUB-F08-S09)', () => {
  test('should render the blocks in the configured order (AC01, AC04)', async ({ page }) => {
    const slug = `${tag}-order`
    await createPage(slug, [cta(`${tag} C`), hero(`${tag} A`), richText(`${tag} B`)])

    await page.goto(`/${slug}`)

    expect(await blockTypes(page)).toEqual(['cta', 'hero', 'richText'])
  })

  test('should show the new order after the administrator reorders the blocks (AC02)', async ({
    page,
  }) => {
    const slug = `${tag}-reorder`
    const doc = await createPage(slug, [hero(`${tag} First`), cta(`${tag} Second`)])
    await page.goto(`/${slug}`)
    expect(await headings(page)).toEqual([`${tag} First`, `${tag} Second`])

    await saveAsAdmin(page, doc.id, {
      _status: 'published',
      layout: [cta(`${tag} Second`), hero(`${tag} First`)],
    })

    await expect
      .poll(
        async () => {
          await page.goto(`/${slug}`)
          return headings(page)
        },
        { timeout: 60_000 },
      )
      .toEqual([`${tag} Second`, `${tag} First`])
  })

  test('should render each block on its own when a type is used twice (AC03)', async ({ page }) => {
    const slug = `${tag}-twice`
    await createPage(slug, [hero(`${tag} One`), hero(`${tag} Two`), hero(`${tag} Three`)])

    await page.goto(`/${slug}`)

    expect(await headings(page)).toEqual([`${tag} One`, `${tag} Two`, `${tag} Three`])
  })
})

test.describe('published pages only (PUB-F08-S10)', () => {
  test('should show not found for a draft page (AC01)', async ({ request }) => {
    const slug = `${tag}-draft`
    await createPage(slug, [hero(`${tag} Draft hero`)], 'draft')

    expect((await request.get(`/${slug}`)).status()).toBe(404)
  })

  test('should render the blocks of a published page (AC02)', async ({ page }) => {
    const slug = `${tag}-live`
    await createPage(slug, [hero(`${tag} Live hero`), richText(`${tag} live text`)])

    const response = await page.goto(`/${slug}`)

    expect(response?.status()).toBe(200)
    expect(await blockTypes(page)).toEqual(['hero', 'richText'])
  })

  test('should show none of the blocks once the page is unpublished (AC01, AC03)', async ({
    page,
  }) => {
    const slug = `${tag}-unpublished`
    const doc = await createPage(slug, [hero(`${tag} Gone hero`)])
    expect((await page.request.get(`/${slug}`)).status()).toBe(200)

    await saveAsAdmin(page, doc.id, { _status: 'draft' })

    await expect.poll(async () => (await page.request.get(`/${slug}`)).status()).toBe(404)
    await page.goto(`/${slug}`)
    await expect(page.getByText(`${tag} Gone hero`)).toHaveCount(0)
  })
})

test.describe('refresh after publish (PUB-F08-S11)', () => {
  test('should show new blocks after the administrator publishes (AC01, AC03)', async ({
    page,
  }) => {
    const slug = `${tag}-publish`
    const doc = await createPage(slug, [], 'draft')
    expect((await page.request.get(`/${slug}`)).status()).toBe(404)

    await saveAsAdmin(page, doc.id, {
      _status: 'published',
      layout: [hero(`${tag} Fresh hero`)],
    })

    // The ticket allows 60 seconds. Poll up to that limit instead of waiting it out.
    await expect
      .poll(async () => (await page.request.get(`/${slug}`)).text(), { timeout: 60_000 })
      .toContain(`${tag} Fresh hero`)
  })

  test('should show an edit of a published page (AC02, AC03)', async ({ page }) => {
    const slug = `${tag}-edit`
    const doc = await createPage(slug, [hero(`${tag} Before`)])

    await saveAsAdmin(page, doc.id, { _status: 'published', layout: [hero(`${tag} After`)] })

    await expect
      .poll(async () => (await page.request.get(`/${slug}`)).text(), { timeout: 60_000 })
      .toContain(`${tag} After`)
  })
})
