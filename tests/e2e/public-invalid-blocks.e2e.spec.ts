import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { content, paragraph } from './helpers/posts'

// PUB-F08-S12 (skip invalid blocks) and S14 (empty page and states). S12-TC01 (a block type that no
// longer exists) is covered in tests/unit/invalid-blocks.spec.tsx: Payload reads only the block
// tables it is configured with, so such a block cannot be stored. S12-TC03 (server log), S14-TC02
// (loading) and S14-TC03 (error) are covered there too.

// Unique per run, so the specs never clash with real content.
const tag = `e2e${randomBytes(3).toString('hex')}`

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { like: tag } } })
  await Promise.all([
    payload.delete({ collection: 'media', where: { filename: { like: tag } } }),
    payload.delete({ collection: 'services', where: { slug: { like: tag } } }),
    payload.delete({ collection: 'posts', where: { slug: { like: tag } } }),
  ])
})

async function createPage(slug: string, layout: unknown[]) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'pages',
    data: { title: `${tag} ${slug}`, slug, _status: 'published', layout: layout as never },
  })
}

async function seedMedia(name: string) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'media',
    data: { alt: `${tag} alt text` },
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-${name}.png`, size: PNG.length },
  })
}

// Validation stops an administrator from saving a block without its data, so a block that lost data
// is made the way old or damaged data would be: by clearing the column directly.
async function clearColumn(table: string, column: string, marker: string) {
  const payload = await getPayload({ config })
  const { pool } = payload.db as unknown as {
    pool: { query: (sql: string, values: unknown[]) => Promise<unknown> }
  }
  await pool.query(`update ${table} set ${column} = null where ${column} = $1`, [marker])
}

const hero = (heading: string, extra: Record<string, unknown> = {}) => ({
  blockType: 'hero',
  heading,
  ...extra,
})
const richText = (text: string) => ({ blockType: 'richText', content: content(paragraph(text)) })
const cta = (heading: string, buttonLabel = `${heading} button`) => ({
  blockType: 'cta',
  heading,
  buttonLabel,
  buttonLink: '/contact',
})
const imageWithText = (text: string, image: number) => ({
  blockType: 'imageWithText',
  image,
  text,
  imagePosition: 'left',
})

const blockTypes = (page: Page) =>
  page
    .locator('main section[data-block-type]')
    .evaluateAll((nodes) => nodes.map((node) => (node as HTMLElement).dataset.blockType))

test.describe('block with missing data (PUB-F08-S12)', () => {
  test('should skip blocks that lost their data and still load the page (AC02)', async ({
    page,
  }) => {
    const slug = `${tag}-missing`
    await createPage(slug, [
      hero(`${tag} Good hero`),
      hero(`${tag} Lost heading`),
      cta(`${tag} Lost label`, `${tag} lost-label`),
      imageWithText(`${tag} lost-text`, (await seedMedia('missing')).id),
      richText(`${tag} Closing`),
    ])
    await clearColumn('pages_blocks_hero', 'heading', `${tag} Lost heading`)
    await clearColumn('pages_blocks_cta', 'button_label', `${tag} lost-label`)
    await clearColumn('pages_blocks_image_with_text', 'text', `${tag} lost-text`)

    const response = await page.goto(`/${slug}`)

    expect(response?.status()).toBe(200)
    expect(await blockTypes(page)).toEqual(['hero', 'richText'])
    await expect(page.getByRole('heading', { name: `${tag} Good hero` })).toBeVisible()
    await expect(page.getByText(`${tag} Closing`)).toBeVisible()
  })
})

test.describe('block that points at deleted content (PUB-F08-S12)', () => {
  test('should leave out a deleted image and keep the block (AC04, AC05)', async ({ page }) => {
    const slug = `${tag}-deleted-image`
    const heroImage = await seedMedia('hero-gone')
    const sideImage = await seedMedia('side-gone')
    await createPage(slug, [
      hero(`${tag} Hero`, { image: heroImage.id }),
      imageWithText(`${tag} side text`, sideImage.id),
    ])
    const payload = await getPayload({ config })
    await payload.delete({ collection: 'media', id: heroImage.id })
    await payload.delete({ collection: 'media', id: sideImage.id })

    const response = await page.goto(`/${slug}`)

    expect(response?.status()).toBe(200)
    expect(await blockTypes(page)).toEqual(['hero', 'imageWithText'])
    await expect(page.getByRole('heading', { name: `${tag} Hero` })).toBeVisible()
    await expect(page.getByText(`${tag} side text`)).toBeVisible()
    await expect(page.locator('main img')).toHaveCount(0)
  })

  test('should leave out a deleted service and a deleted post (AC04, AC05)', async ({ page }) => {
    const payload = await getPayload({ config })
    const service = await payload.create({
      collection: 'services',
      data: { title: `${tag} gone-service`, slug: `${tag}-gone`, summary: 'x', sortOrder: 0 },
    })
    const post = await payload.create({
      collection: 'posts',
      data: {
        title: `${tag} gone-post`,
        slug: `${tag}-gone-post`,
        excerpt: 'x',
        content: content(paragraph('x')),
        _status: 'published',
        publishedAt: '2099-02-01T00:00:00.000Z',
      },
    })
    const slug = `${tag}-deleted-items`
    await createPage(slug, [
      { blockType: 'servicesList', mode: 'all' },
      { blockType: 'featuredPosts' },
      richText(`${tag} still here`),
    ])
    await payload.delete({ collection: 'services', id: service.id })
    await payload.delete({ collection: 'posts', id: post.id })

    const response = await page.goto(`/${slug}`)

    expect(response?.status()).toBe(200)
    await expect(page.getByText(`${tag} still here`)).toBeVisible()
    await expect(page.getByText(`${tag} gone-service`)).toHaveCount(0)
    await expect(page.getByText(`${tag} gone-post`)).toHaveCount(0)
  })
})

test.describe('page states (PUB-F08-S14)', () => {
  test('should show the page shell without an error when the page has no blocks (AC01)', async ({
    page,
  }) => {
    const slug = `${tag}-empty`
    await createPage(slug, [])

    const response = await page.goto(`/${slug}`)

    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: `${tag} ${slug}` })).toBeVisible()
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.locator('main section')).toHaveCount(0)
    await expect(page.getByText('Something didn’t go as planned.')).toHaveCount(0)
  })

  test('should show the full page when it loads without problems (AC04)', async ({ page }) => {
    const slug = `${tag}-success`
    await createPage(slug, [hero(`${tag} Welcome`), richText(`${tag} body text`)])

    const response = await page.goto(`/${slug}`)

    expect(response?.status()).toBe(200)
    expect(await blockTypes(page)).toEqual(['hero', 'richText'])
    await expect(page.getByText(`${tag} body text`)).toBeVisible()
    await expect(page.getByText('Something didn’t go as planned.')).toHaveCount(0)
  })
})
