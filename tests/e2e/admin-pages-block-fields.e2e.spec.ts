import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createTestAdmin, type TestAdmin } from './helpers/admin-user'
import { content, paragraph } from './helpers/posts'

let admin: TestAdmin
// Unique per run, so the specs never clash with real pages. Every slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

const LIST_URL = '/admin/collections/pages'
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

type Layout = NonNullable<Awaited<ReturnType<typeof createPage>>['layout']>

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

async function signIn(page: Page) {
  const response = await page.request.post('/api/users/login', {
    data: { email: admin.email, password: admin.password },
  })
  expect(response).toBeOK()
}

async function seedMedia(name: string) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'media',
    data: { alt: 'Test image' },
    file: { data: PNG, mimetype: 'image/png', name, size: PNG.length },
  })
}

async function createPage(
  slug: string,
  layout: unknown[],
  status: 'draft' | 'published' = 'draft',
) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: { title: `${tag} ${slug}`, slug, _status: status, layout: layout as never },
  })
}

async function storedLayout(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    draft: true,
    depth: 0,
    limit: 1,
  })
  return docs[0]?.layout as Layout | undefined
}

const hero = (extra: Record<string, unknown> = {}) => ({
  blockType: 'hero',
  heading: 'Welcome',
  ...extra,
})
const imageWithText = (image: number, extra: Record<string, unknown> = {}) => ({
  blockType: 'imageWithText',
  image,
  text: 'Our story',
  imagePosition: 'left',
  ...extra,
})

async function addBlock(page: Page, label: string) {
  await page.getByRole('button', { name: /^Add Block$/i }).click()
  await page.getByRole('button', { name: label, exact: true }).click()
}

const SAVE_DRAFT = /^Save Draft$/

test.describe('Hero block (CMS-F03-S04-AC01, AC03, AC04, AC07)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  test('should show the heading, subheading, image and button fields (AC01)', async ({ page }) => {
    const doc = await createPage(`${tag}-hero-fields`, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Hero')

    for (const label of ['Heading', 'Subheading', 'Image', 'Button label', 'Button link']) {
      await expect(
        page.locator('#layout-row-0').getByText(label, { exact: true }).first(),
      ).toBeVisible()
    }
  })

  test('should store the Hero fields after the administrator fills them and saves (AC07)', async ({
    page,
  }) => {
    const slug = `${tag}-hero-save`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Hero')
    await page.locator('#field-layout__0__heading').fill('Hello world')
    await page.locator('#field-layout__0__subheading').fill('A short line')
    await page.locator('#field-layout__0__buttonLabel').fill('Contact us')
    await page.locator('#field-layout__0__buttonLink').fill('/contact')
    await page.getByRole('button', { name: SAVE_DRAFT }).click()
    await expect(page.getByText(/updated successfully/i).first()).toBeVisible()

    expect((await storedLayout(slug))?.[0]).toMatchObject({
      heading: 'Hello world',
      subheading: 'A short line',
      buttonLabel: 'Contact us',
      buttonLink: '/contact',
    })
  })

  test('should show an error and not save when the heading is empty (AC03)', async ({ page }) => {
    const slug = `${tag}-hero-empty`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Hero')
    await page.getByRole('button', { name: SAVE_DRAFT }).click()

    await expect(page.getByText('Heading is required.').first()).toBeVisible()
    expect(await storedLayout(slug)).toEqual([])
  })

  test('should save a heading of 100 characters and refuse 101 (AC03)', async () => {
    await expect(
      createPage(`${tag}-h100`, [hero({ heading: 'x'.repeat(100) })]),
    ).resolves.toBeTruthy()
    await expect(createPage(`${tag}-h101`, [hero({ heading: 'x'.repeat(101) })])).rejects.toThrow()
  })

  test('should save a subheading of 250 characters and refuse 251 (AC04)', async () => {
    await expect(
      createPage(`${tag}-s250`, [hero({ subheading: 'x'.repeat(250) })]),
    ).resolves.toBeTruthy()
    await expect(
      createPage(`${tag}-s251`, [hero({ subheading: 'x'.repeat(251) })]),
    ).rejects.toThrow()
  })

  test('should refuse a button link that is not safe (AC01)', async () => {
    await expect(
      createPage(`${tag}-link`, [hero({ buttonLabel: 'Go', buttonLink: 'javascript:alert(1)' })]),
    ).rejects.toThrow()
  })

  test('should show the Hero on the public page (AC07)', async ({ page }) => {
    const slug = `${tag}-hero-public`
    await createPage(slug, [hero({ subheading: 'Sub line' })], 'published')

    await page.goto(`/${slug}`)

    await expect(page.locator('section[data-block-type="hero"] h2')).toHaveText('Welcome')
    await expect(page.getByText('Sub line')).toBeVisible()
  })
})

test.describe('Rich text block (CMS-F03-S04-AC02, AC05, AC06, AC07)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  test('should store formatted text typed in the editor (AC02, AC07)', async ({ page }) => {
    const slug = `${tag}-rich-save`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Rich text')
    await page.locator('#layout-row-0 [contenteditable="true"]').first().fill('Some page text')
    await page.getByRole('button', { name: SAVE_DRAFT }).click()
    await expect(page.getByText(/updated successfully/i).first()).toBeVisible()

    expect(JSON.stringify((await storedLayout(slug))?.[0])).toContain('Some page text')
  })

  test('should show an error and not save when the content is empty (AC05, AC06)', async ({
    page,
  }) => {
    const slug = `${tag}-rich-empty`
    const doc = await createPage(slug, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Rich text')
    await page.getByRole('button', { name: SAVE_DRAFT }).click()

    await expect(page.getByText('Content is required.').first()).toBeVisible()
    expect(await storedLayout(slug)).toEqual([])
  })

  test('should refuse content that is only an empty paragraph (AC05)', async () => {
    await expect(
      createPage(`${tag}-rich-blank`, [{ blockType: 'richText', content: content(paragraph()) }]),
    ).rejects.toThrow()
  })

  test('should show the text on the public page (AC07)', async ({ page }) => {
    const slug = `${tag}-rich-public`
    await createPage(
      slug,
      [{ blockType: 'richText', content: content(paragraph('Public words')) }],
      'published',
    )

    await page.goto(`/${slug}`)

    await expect(page.locator('section[data-block-type="richText"]')).toContainText('Public words')
  })
})

test.describe('Image with text block (CMS-F03-S05)', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  test('should let the administrator choose an image from Media (AC01)', async ({ page }) => {
    await seedMedia(`${tag}-pick.png`)
    const doc = await createPage(`${tag}-iwt-pick`, [])
    await page.goto(`${LIST_URL}/${doc.id}`)

    await addBlock(page, 'Image with text')
    await page
      .locator('#layout-row-0')
      .getByRole('button', { name: /choose from existing/i })
      .click()

    await expect(page.getByText(`${tag}-pick.png`).first()).toBeVisible()
  })

  test('should store the image, text and position (AC02)', async () => {
    const media = await seedMedia(`${tag}-store.png`)
    const slug = `${tag}-iwt-store`
    await createPage(slug, [imageWithText(media.id, { heading: 'About', imagePosition: 'right' })])

    expect((await storedLayout(slug))?.[0]).toMatchObject({
      image: media.id,
      heading: 'About',
      text: 'Our story',
      imagePosition: 'right',
    })
  })

  test('should refuse a block without an image or without text (AC05)', async () => {
    const media = await seedMedia(`${tag}-req.png`)
    await expect(
      createPage(`${tag}-iwt-noimg`, [{ blockType: 'imageWithText', text: 'Story' }]),
    ).rejects.toThrow()
    await expect(
      createPage(`${tag}-iwt-notext`, [{ blockType: 'imageWithText', image: media.id }]),
    ).rejects.toThrow()
  })

  test('should save without a heading and refuse a position other than left or right (AC05)', async () => {
    const media = await seedMedia(`${tag}-pos.png`)
    await expect(createPage(`${tag}-iwt-nohead`, [imageWithText(media.id)])).resolves.toBeTruthy()
    await expect(
      createPage(`${tag}-iwt-center`, [imageWithText(media.id, { imagePosition: 'center' })]),
    ).rejects.toThrow()
  })

  test('should warn the administrator when the image was deleted later (AC03)', async ({
    page,
  }) => {
    const media = await seedMedia(`${tag}-gone.png`)
    const doc = await createPage(`${tag}-iwt-warn`, [imageWithText(media.id)])
    const payload = await getPayload({ config })
    await payload.delete({ collection: 'media', id: media.id })

    await page.goto(`${LIST_URL}/${doc.id}`)

    await expect(page.getByTestId('deleted-image-warning')).toContainText(/deleted from Media/i)
  })

  test('should not warn when the image still exists (AC03)', async ({ page }) => {
    const media = await seedMedia(`${tag}-kept.png`)
    const doc = await createPage(`${tag}-iwt-kept`, [imageWithText(media.id)])

    await page.goto(`${LIST_URL}/${doc.id}`)

    await expect(page.locator('#layout-row-0')).toBeVisible()
    await expect(page.getByTestId('deleted-image-warning')).toHaveCount(0)
  })

  test('should show the image on the public page (AC04)', async ({ page }) => {
    const media = await seedMedia(`${tag}-public.png`)
    const slug = `${tag}-iwt-public`
    await createPage(slug, [imageWithText(media.id)], 'published')

    await page.goto(`/${slug}`)

    await expect(page.locator('section[data-block-type="imageWithText"] img')).toHaveCount(1)
  })

  test('should leave the image out of the public page after it is deleted (AC04)', async ({
    page,
  }) => {
    const media = await seedMedia(`${tag}-removed.png`)
    const slug = `${tag}-iwt-removed`
    await createPage(slug, [imageWithText(media.id)], 'published')
    const payload = await getPayload({ config })
    await payload.delete({ collection: 'media', id: media.id })

    const response = await page.goto(`/${slug}`)

    expect(response?.status()).toBe(200)
    await expect(page.locator('section[data-block-type="imageWithText"]')).toContainText(
      'Our story',
    )
    await expect(page.locator('section[data-block-type="imageWithText"] img')).toHaveCount(0)
  })
})
