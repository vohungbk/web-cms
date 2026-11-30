import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { content, paragraph } from './helpers/posts'

// PUB-F03-S03 (Open service detail), S04 (View service detail), S05 (Resolve service URL),
// S06 (Return to services) and S08 (Services states, Success). Real services may exist, so the
// specs look only at their own ones, and only the records this run created are deleted. Loading and
// error states depend on timing, so they are covered in the unit specs.
test.describe.configure({ mode: 'serial' })

const tag = `e2e${randomBytes(3).toString('hex')}`
const DESKTOP = { width: 1280, height: 800 }
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const IMAGE_ALT = `${tag} team at a table`

let admin: TestAdmin
const ids: Record<string, number | string> = {}

const slugOf = (name: string) => `${tag}-${name}`

async function createService(name: string, sortOrder: number, image?: number | string) {
  const payload = await getPayload({ config })
  const doc = await payload.create({
    collection: 'services',
    data: {
      title: `${tag} ${name}`,
      slug: slugOf(name),
      summary: `${tag} summary of ${name}`,
      description: content(paragraph(`${tag} full description of ${name}`)) as never,
      sortOrder,
      ...(image ? { image: Number(image) } : {}),
    },
  })
  ids[name] = doc.id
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
  const media = await payload.create({
    collection: 'media',
    data: { alt: IMAGE_ALT },
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-photo.png`, size: PNG.length },
  })
  await createService('a', -999999, media.id)
  await createService('b', -999998)
  await createService('gone', -999997)
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'services', where: { slug: { like: tag } } })
  await payload.delete({ collection: 'media', where: { filename: { like: tag } } })
  await admin?.remove()
})

test.describe('Open service detail (PUB-F03-S03)', () => {
  test.use({ viewport: DESKTOP })

  test('should show a link to the detail page for each service (AC02)', async ({ page }) => {
    await page.goto('/services')

    for (const name of ['a', 'b']) {
      const card = cards(page).filter({ hasText: `${tag} ${name}` })
      await expect(card.getByRole('link')).toHaveAttribute('href', `/services/${slugOf(name)}`)
    }
  })

  test('should open the detail page when the visitor clicks a service (AC01, AC03)', async ({
    page,
  }) => {
    await page.goto('/services')

    await cards(page)
      .filter({ hasText: `${tag} b` })
      .getByRole('link')
      .click()

    await expect(page).toHaveURL(new RegExp(`/services/${slugOf('b')}$`))
    await expect(page.getByRole('heading', { level: 1, name: `${tag} b` })).toBeVisible()
  })
})

test.describe('View service detail (PUB-F03-S04, S08)', () => {
  test.use({ viewport: DESKTOP })

  test('should show the title, the summary and the full description (S04 AC01, AC02)', async ({
    page,
  }) => {
    await page.goto(`/services/${slugOf('a')}`)

    await expect(page.getByRole('heading', { level: 1, name: `${tag} a` })).toBeVisible()
    await expect(page.getByText(`${tag} summary of a`)).toBeVisible()
    await expect(page.getByText(`${tag} full description of a`)).toBeVisible()
  })

  test('should show the image with its alt text when the service has one (S04 AC03)', async ({
    page,
  }) => {
    await page.goto(`/services/${slugOf('a')}`)

    await expect(page.getByRole('img', { name: IMAGE_ALT })).toBeVisible()
  })

  test('should show no image for a service without one (S04 AC03)', async ({ page }) => {
    await page.goto(`/services/${slugOf('b')}`)

    await expect(page.getByRole('heading', { level: 1, name: `${tag} b` })).toBeVisible()
    await expect(page.locator('main img')).toHaveCount(0)
  })

  test('should show the page in the Success state once it has loaded (S08 AC05)', async ({
    page,
  }) => {
    const response = await page.goto(`/services/${slugOf('a')}`)

    expect(response?.status()).toBe(200)
    await expect(page.getByRole('status')).toHaveCount(0)
  })

  test('should show the list in the Success state once it has loaded (S08 AC04)', async ({
    page,
  }) => {
    const response = await page.goto('/services')

    expect(response?.status()).toBe(200)
    await expect(cards(page).filter({ hasText: `${tag} a` })).toBeVisible()
    await expect(page.getByRole('status')).toHaveCount(0)
  })
})

test.describe('Resolve service URL (PUB-F03-S05)', () => {
  test.use({ viewport: DESKTOP })

  test('should use /services/{slug} for a published service (AC01, AC05)', async ({ request }) => {
    const response = await request.get(`/services/${slugOf('a')}`)

    expect(response.status()).toBe(200)
  })

  test('should show not found without a stack trace for an unknown slug (AC02)', async ({
    page,
  }) => {
    const response = await page.goto(`/services/${tag}-no-such-service`)

    expect(response?.status()).toBe(404)
    // The text a visitor sees. The raw page of a dev server also holds internal data with paths.
    const visible = await page.locator('body').innerText()
    expect(visible).toContain('could not be found')
    expect(visible).not.toMatch(/node_modules|\sat\s.+\(.+:\d+:\d+\)/)
  })

  test('should show not found after the service is deleted, also for a visitor already on it (AC03, AC04)', async ({
    page,
  }) => {
    await page.goto(`/services/${slugOf('gone')}`)
    await expect(page.getByRole('heading', { level: 1, name: `${tag} gone` })).toBeVisible()

    await signIn(page)
    const deleted = await page.request.delete(`/api/services/${ids.gone}`)
    expect(deleted).toBeOK()

    const response = await page.goto(`/services/${slugOf('gone')}`)

    expect(response?.status()).toBe(404)
  })
})

test.describe('Return to services (PUB-F03-S06)', () => {
  test.use({ viewport: DESKTOP })

  test('should open the list with the same order and no error (AC01, AC02, AC03)', async ({
    page,
  }) => {
    await page.goto('/services')
    await expect(cards(page).filter({ hasText: `${tag} b` })).toBeVisible()
    const before = await ownTitles(page)

    await cards(page)
      .filter({ hasText: `${tag} a` })
      .getByRole('link')
      .click()
    await page.getByRole('link', { name: /Back to services/ }).click()

    await expect(page).toHaveURL(/\/services$/)
    await expect(cards(page).filter({ hasText: `${tag} b` })).toBeVisible()
    expect(await ownTitles(page)).toEqual(before)
    await expect(
      page.getByRole('heading', { name: 'Something didn’t go as planned.' }),
    ).toHaveCount(0)
  })
})
