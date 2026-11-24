import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { SERVICES_PAGE_SLUG } from '../../src/lib/services-page'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'

// PUB-F03-S01 (Services list), S02 (Intro and call to action) and S09 (Show published only).
// The Services page is the CMS page with the slug "services" and it is the only page with that
// slug, so the specs run one after the other. Any Services page that already exists is moved aside
// and put back, and only the records this run created are deleted. Real services may exist, so the
// specs look only at their own ones. The "no services at all" cases (S07) depend on every service
// in the database, so they are covered in tests/unit/services-page.spec.tsx.
test.describe.configure({ mode: 'serial' })

const tag = `e2e${randomBytes(3).toString('hex')}`
const DESKTOP = { width: 1280, height: 800 }
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const HERO = `${tag} Expertise that moves you forward`
const CTA_HEADING = `${tag} Not sure where to start`
const IMAGE_ALT = `${tag} compass`

let admin: TestAdmin
let servicesPageId: number | string | undefined
let movedPage: { id: number | string; status: 'draft' | 'published' } | undefined
let mediaId: number | string
const serviceIds: Record<string, number | string> = {}

async function createService(name: string, sortOrder: number, image?: number | string) {
  const payload = await getPayload({ config })
  const doc = await payload.create({
    collection: 'services',
    data: {
      title: `${tag} ${name}`,
      slug: `${tag}-${name}`,
      summary: `${tag} summary of ${name}`,
      sortOrder,
      ...(image ? { image: Number(image) } : {}),
    },
  })
  serviceIds[name] = doc.id
}

async function signIn(page: Page) {
  const login = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(login).toBeOK()
}

const cards = (page: Page) => page.getByTestId('services-catalogue-item')
const ownTitles = async (page: Page) =>
  (await cards(page).getByRole('heading', { level: 2 }).allTextContents()).filter((title) =>
    title.startsWith(tag),
  )

test.beforeAll(async () => {
  admin = await createTestAdmin()
  const payload = await getPayload({ config })

  // The published copy of an existing page keeps its slug until it is saved without a draft, so it
  // is moved aside that way. It keeps its publication state and is put back after.
  const existing = await payload.find({
    collection: 'pages',
    where: { slug: { equals: SERVICES_PAGE_SLUG } },
    limit: 1,
    depth: 0,
  })
  if (existing.docs[0]) {
    movedPage = { id: existing.docs[0].id, status: existing.docs[0]._status ?? 'draft' }
    await payload.update({
      collection: 'pages',
      id: movedPage.id,
      data: { slug: `${tag}-moved-services`, _status: movedPage.status },
    })
  }

  const media = await payload.create({
    collection: 'media',
    data: { alt: IMAGE_ALT },
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-icon.png`, size: PNG.length },
  })
  mediaId = media.id

  // Created out of sort order. "b" and "a" share a sort order, so the title decides between them.
  await createService('c', -999997)
  await createService('b', -999999, mediaId)
  await createService('a', -999999)

  const page = await payload.create({
    collection: 'pages',
    data: {
      title: `${tag} Services`,
      slug: SERVICES_PAGE_SLUG,
      _status: 'published',
      layout: [
        { blockType: 'hero', heading: HERO, subheading: `${tag} We meet you where you are` },
        {
          blockType: 'cta',
          heading: CTA_HEADING,
          text: `${tag} Tell us what is on your mind`,
          buttonLabel: 'Contact us',
          buttonLink: '/contact',
        },
      ] as never,
    },
  })
  servicesPageId = page.id
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  // Only what this spec created is deleted, never a page found by its slug.
  if (servicesPageId) await payload.delete({ collection: 'pages', id: servicesPageId })
  await payload.delete({ collection: 'services', where: { slug: { like: tag } } })
  await payload.delete({ collection: 'media', where: { filename: { like: tag } } })
  if (movedPage) {
    await payload.update({
      collection: 'pages',
      id: movedPage.id,
      data: { slug: SERVICES_PAGE_SLUG, _status: movedPage.status },
    })
  }
  await admin?.remove()
})

test.describe('Services list (PUB-F03-S01)', () => {
  test.use({ viewport: DESKTOP })

  test('should show the title and the summary of each service (AC01)', async ({ page }) => {
    await page.goto('/services')

    for (const name of ['a', 'b', 'c']) {
      const card = cards(page).filter({ hasText: `${tag} ${name}` })
      await expect(card.getByRole('heading', { level: 2, name: `${tag} ${name}` })).toBeVisible()
      await expect(card.getByText(`${tag} summary of ${name}`)).toBeVisible()
    }
  })

  test('should show the image of a service that has one (AC02)', async ({ page }) => {
    await page.goto('/services')

    const withImage = cards(page).filter({ hasText: `${tag} b` })

    await expect(withImage.locator('img')).toHaveCount(1)
    await expect(
      cards(page)
        .filter({ hasText: `${tag} c` })
        .locator('img'),
    ).toHaveCount(0)
  })

  test('should show the services in the CMS sort order, with the title breaking a tie (AC03, AC04)', async ({
    page,
  }) => {
    await page.goto('/services')
    await expect(cards(page).filter({ hasText: `${tag} c` })).toBeVisible()

    expect(await ownTitles(page)).toEqual([`${tag} a`, `${tag} b`, `${tag} c`])
  })
})

test.describe('Intro and call to action (PUB-F03-S02)', () => {
  test.use({ viewport: DESKTOP })

  test('should show the intro above the list (AC01)', async ({ page }) => {
    await page.goto('/services')
    const heading = page.getByRole('heading', { level: 1, name: HERO })
    const firstCard = cards(page).first()
    await expect(firstCard).toBeVisible()

    const [intro, list] = await Promise.all([heading.boundingBox(), firstCard.boundingBox()])

    expect(intro && list && intro.y < list.y).toBe(true)
  })

  test('should show the call to action when one is configured (AC02)', async ({ page }) => {
    await page.goto('/services')

    const band = page.locator('section[data-block-type="cta"]')

    await expect(band.getByRole('heading', { name: CTA_HEADING })).toBeVisible()
    await expect(band.getByRole('link', { name: 'Contact us' })).toBeVisible()
  })

  test('should open the Contact address when the visitor clicks the call to action (AC03)', async ({
    page,
  }) => {
    await page.goto('/services')

    await page.locator('section[data-block-type="cta"]').getByRole('link').click()

    // The Contact page comes with its own feature, so only the address is checked.
    await expect(page).toHaveURL(/\/contact$/)
  })

  test('should still show the list when the Services page is not published', async ({ page }) => {
    await signIn(page)
    const response = await page.request.patch(`/api/pages/${servicesPageId}`, {
      data: { _status: 'draft' },
    })
    expect(response).toBeOK()

    const result = await page.goto('/services')

    expect(result?.status()).toBe(200)
    await expect(cards(page).filter({ hasText: `${tag} a` })).toBeVisible()
    await expect(page.getByText(HERO)).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1, name: 'Services' })).toBeVisible()
  })
})

test.describe('Show published only (PUB-F03-S09)', () => {
  test.use({ viewport: DESKTOP })

  test('should have no draft state for services (AC03)', async () => {
    const payload = await getPayload({ config })

    expect(payload.collections.services.config.versions).toBeFalsy()
  })

  test('should show every service in the CMS (AC01)', async ({ page }) => {
    await page.goto('/services')

    await expect(cards(page).filter({ hasText: `${tag} a` })).toBeVisible()
    expect(await ownTitles(page)).toHaveLength(Object.keys(serviceIds).length)
  })

  test('should not show a service after an administrator deletes it (AC02, AC04)', async ({
    page,
  }) => {
    await signIn(page)
    const response = await page.request.delete(`/api/services/${serviceIds.c}`)
    expect(response).toBeOK()

    await page.goto('/services')

    await expect(cards(page).filter({ hasText: `${tag} a` })).toBeVisible()
    await expect(page.getByText(`${tag} c`)).toHaveCount(0)
  })
})
