import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { LANDING_SLUG } from '../../src/lib/landing'
import { pageOverflow } from './helpers/layout'

// PUB-F07-S01 to S05 (Landing page). Landing is the CMS page with the slug "landing" and it is the
// only page with that slug, so the specs run one after the other. Any Landing page that already
// exists is moved aside and put back.
test.describe.configure({ mode: 'serial' })

const tag = `e2e${randomBytes(3).toString('hex')}`
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

const DESKTOP = { width: 1280, height: 800 }
const TABLET = { width: 768, height: 1024 }
const MOBILE = { width: 375, height: 812 }

const SEO_TITLE = `${tag} SEO title`
const SEO_DESCRIPTION = `${tag} SEO description`

let movedLandingId: number | string | undefined
let mediaId: number | string

const blockTypes = (page: Page) =>
  page
    .locator('main section')
    .evaluateAll((nodes) => nodes.map((n) => (n as HTMLElement).dataset.blockType))

const hero = (link = '/contact') => ({
  blockType: 'hero',
  heading: `${tag} Next chapter`,
  subheading: `${tag} intro`,
  image: mediaId,
  buttonLabel: 'Book now',
  buttonLink: link,
})
const support = () => ({
  blockType: 'imageWithText',
  image: mediaId,
  heading: `${tag} Partner who listens`,
  text: `${tag} support text`,
  imagePosition: 'left',
})
const cta = (link = '/blog') => ({
  blockType: 'cta',
  heading: `${tag} One conversation`,
  buttonLabel: 'Talk to us',
  buttonLink: link,
})

// Replaces the Landing page. `layout` null means the page does not exist at all.
async function setLanding(
  layout: unknown[] | null,
  options: { status?: 'draft' | 'published'; seo?: object } = {},
) {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { equals: LANDING_SLUG } } })
  if (!layout) return
  await payload.create({
    collection: 'pages',
    data: {
      title: `${tag} Landing`,
      slug: LANDING_SLUG,
      _status: options.status ?? 'published',
      layout: layout as never,
      ...(options.seo ? { seo: options.seo } : {}),
    },
  })
}

test.beforeAll(async () => {
  const payload = await getPayload({ config })
  const existing = await payload.find({
    collection: 'pages',
    where: { slug: { equals: LANDING_SLUG } },
    draft: true,
    limit: 1,
    depth: 0,
  })
  if (existing.docs[0]) {
    movedLandingId = existing.docs[0].id
    await payload.update({
      collection: 'pages',
      id: existing.docs[0].id,
      data: { slug: `${tag}-moved-landing` },
      draft: true,
    })
  }
  const media = await payload.create({
    collection: 'media',
    data: { alt: `${tag} alt text` },
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-landing.png`, size: PNG.length },
  })
  mediaId = media.id
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({
    collection: 'pages',
    where: { or: [{ slug: { equals: LANDING_SLUG } }, { slug: { like: tag } }] },
  })
  await payload.delete({ collection: 'media', where: { filename: { like: tag } } })
  if (movedLandingId) {
    await payload.update({
      collection: 'pages',
      id: movedLandingId,
      data: { slug: LANDING_SLUG },
      draft: true,
    })
  }
})

test.describe('View landing page (PUB-F07-S01)', () => {
  test.use({ viewport: DESKTOP })

  test('should show its blocks in the CMS order and the Success state (AC01, AC04, S05-AC02)', async ({
    page,
  }) => {
    await setLanding([hero(), support(), cta()])

    const response = await page.goto(`/${LANDING_SLUG}`)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('status')).toHaveCount(0)
    expect(await blockTypes(page)).toEqual(['hero', 'imageWithText', 'cta'])
    await expect(page.getByRole('heading', { level: 1, name: `${tag} Next chapter` })).toBeVisible()
  })

  test('should follow the order when the administrator moves a block', async ({ page }) => {
    await setLanding([cta(), support(), hero()])

    await page.goto(`/${LANDING_SLUG}`)
    expect(await blockTypes(page)).toEqual(['cta', 'imageWithText', 'hero'])
  })

  test('should open the configured destination from the hero and the call to action (AC02)', async ({
    page,
  }) => {
    await setLanding([hero('/contact'), cta('/blog')])
    await page.goto(`/${LANDING_SLUG}`)

    await page.locator('section[data-block-type="cta"]').getByRole('link').click()

    await expect(page).toHaveURL(/\/blog$/)
    await page.goto(`/${LANDING_SLUG}`)
    await page.locator('section[data-block-type="hero"]').getByRole('link').click()
    await expect(page).toHaveURL(/\/contact$/)
  })

  for (const [label, path] of [
    ['Home', '/'],
    ['About', '/about'],
    ['Services', '/services'],
    ['Blog', '/blog'],
    ['Contact', '/contact'],
  ] as const) {
    test(`should open ${label} from the main navigation (AC03)`, async ({ page }) => {
      await setLanding([hero()])
      await page.goto(`/${LANDING_SLUG}`)

      await page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: label })
        .click()

      await expect(page).toHaveURL(new RegExp(path === '/' ? '/$' : `${path}$`))
    })
  }

  for (const [name, size] of [
    ['mobile', MOBILE],
    ['tablet', TABLET],
    ['desktop', DESKTOP],
  ] as const) {
    test(`should not scroll sideways on ${name}`, async ({ page }) => {
      await setLanding([hero(), support(), cta()])
      await page.setViewportSize(size)

      await page.goto(`/${LANDING_SLUG}`)

      await expect(page.getByText(`${tag} support text`)).toBeVisible()
      expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
    })
  }
})

test.describe('Open landing by URL (PUB-F07-S02)', () => {
  test('should open the page at its slug when it is published (AC01)', async ({ request }) => {
    await setLanding([hero()])

    expect((await request.get(`/${LANDING_SLUG}`)).status()).toBe(200)
  })

  for (const [name, layout, status] of [
    ['unpublished', [hero()], 'draft'],
    ['missing', null, 'published'],
  ] as const) {
    test(`should show not found without a stack trace when the page is ${name} (AC02, AC04)`, async ({
      page,
    }) => {
      await setLanding(layout as unknown[] | null, { status })

      const response = await page.goto(`/${LANDING_SLUG}`)
      const body = await page.content()

      expect(response?.status()).toBe(404)
      expect(body).not.toContain(`${tag} Next chapter`)
      expect(body).not.toMatch(/node_modules|\sat\s.+\(.+:\d+:\d+\)/)
    })
  }

  test('should show not found when the page is unpublished after the link was shared (AC03)', async ({
    page,
    request,
  }) => {
    await setLanding([hero()])
    expect((await request.get(`/${LANDING_SLUG}`)).status()).toBe(200)

    const payload = await getPayload({ config })
    await payload.update({
      collection: 'pages',
      where: { slug: { equals: LANDING_SLUG } },
      data: { _status: 'draft' },
    })

    await expect.poll(async () => (await page.goto(`/${LANDING_SLUG}`))?.status()).toBe(404)
  })

  test('should not list the page in the main navigation (AC05)', async ({ page }) => {
    await setLanding([hero()])

    await page.goto('/')

    await expect(
      page.getByRole('navigation', { name: 'Main' }).locator(`a[href="/${LANDING_SLUG}"]`),
    ).toHaveCount(0)
  })

  test('should list the page in the sitemap while it is published (AC05)', async ({ request }) => {
    await setLanding([hero()])

    await expect
      .poll(async () => (await request.get('/sitemap.xml')).text(), { timeout: 60_000 })
      .toContain(`/${LANDING_SLUG}</loc>`)
  })
})

test.describe('Render landing metadata (PUB-F07-S03)', () => {
  test('should render the SEO title, description and social data (AC01, AC02)', async ({
    page,
  }) => {
    await setLanding([hero()], { seo: { title: SEO_TITLE, description: SEO_DESCRIPTION } })

    await page.goto(`/${LANDING_SLUG}`)

    await expect(page).toHaveTitle(SEO_TITLE)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      SEO_DESCRIPTION,
    )
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', SEO_TITLE)
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
      'content',
      SEO_DESCRIPTION,
    )
  })

  test('should use the defaults when no SEO values are set (AC03)', async ({ page }) => {
    await setLanding([hero()])

    await page.goto(`/${LANDING_SLUG}`)

    expect((await page.title()).trim()).not.toBe('')
    expect(
      await page.locator('meta[property="og:title"]').first().getAttribute('content'),
    ).toBeTruthy()
  })
})

test.describe('Empty or conflicting page (PUB-F07-S04)', () => {
  test.use({ viewport: DESKTOP })

  test('should show an empty shell with the header and footer and no error (AC01, AC03)', async ({
    page,
  }) => {
    await setLanding([])

    const response = await page.goto(`/${LANDING_SLUG}`)

    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: `${tag} Landing` })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeVisible()
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  })

  test('should reject a slug that another page uses, then accept an edited slug (AC02, AC04)', async () => {
    await setLanding([hero()])
    const payload = await getPayload({ config })
    const data = { title: `${tag} Copy`, _status: 'draft' as const }

    await expect(
      payload.create({ collection: 'pages', data: { ...data, slug: LANDING_SLUG } }),
    ).rejects.toThrow()

    const saved = await payload.create({
      collection: 'pages',
      data: { ...data, slug: `${tag}-landing-copy` },
    })
    expect(saved.slug).toBe(`${tag}-landing-copy`)
  })
})
