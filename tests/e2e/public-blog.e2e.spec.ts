import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { createPost } from './helpers/posts'

// PUB-F04-S01 (View published posts), S02 (Open post), S05 (Cards without image) and S06 (Refresh
// after publish). Real posts may exist, so every check looks only at the posts this run created.
// The Blog shows 9 posts a page (PUB-F04-S03), so the posts with a date are dated in 2099 to stay
// on page 1 whatever else is in the database.
const tag = `e2e${randomBytes(3).toString('hex')}`
const DESKTOP = { width: 1280, height: 800 }
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const IMAGE_ALT = `${tag} team photo`

let mediaId: number

test.beforeAll(async () => {
  const payload = await getPayload({ config })
  const media = await payload.create({
    collection: 'media',
    data: { alt: IMAGE_ALT },
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-photo.png`, size: PNG.length },
  })
  mediaId = Number(media.id)
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'posts', where: { slug: { like: tag } } })
  await payload.delete({ collection: 'media', where: { filename: { like: tag } } })
})

async function setStatus(slug: string, status: 'draft' | 'published') {
  const payload = await getPayload({ config })
  await payload.update({
    collection: 'posts',
    where: { slug: { equals: slug } },
    data: { _status: status },
  })
}

const card = (page: Page, title: string) =>
  page.getByTestId('blog-post-item').filter({ hasText: title })
const ownTitles = async (page: Page) =>
  (
    await page.getByTestId('blog-post-item').getByRole('heading', { level: 2 }).allTextContents()
  ).filter((title) => title.startsWith(tag))

test.describe('visitor', () => {
  test.use({ viewport: DESKTOP })

  test('should list published posts newest first and leave out a draft (S01 AC01, AC04)', async ({
    page,
  }) => {
    await createPost(tag, `${tag}-old`, 'published', {
      title: `${tag} Old`,
      publishedAt: '2099-01-10T00:00:00.000Z',
    })
    await createPost(tag, `${tag}-new`, 'published', {
      title: `${tag} New`,
      publishedAt: '2099-03-10T00:00:00.000Z',
    })
    await createPost(tag, `${tag}-draft`, 'draft', { title: `${tag} Draft` })

    await page.goto('/blog')
    await expect(card(page, `${tag} New`)).toBeVisible()

    expect(await ownTitles(page)).toEqual([`${tag} New`, `${tag} Old`])
  })

  test('should show the title, excerpt, image and date on a card (S01 AC02, AC03, S05 AC03)', async ({
    page,
  }) => {
    const slug = `${tag}-full`
    await createPost(tag, slug, 'published', {
      title: `${tag} Full`,
      publishedAt: '2099-03-01T00:00:00.000Z',
      featuredImage: mediaId,
    })

    await page.goto('/blog')

    const full = card(page, `${tag} Full`)
    await expect(full.getByRole('heading', { level: 2, name: `${tag} Full` })).toBeVisible()
    await expect(full.getByText(`${tag} excerpt of ${slug}`)).toBeVisible()
    await expect(full.getByText('1 March 2099')).toBeVisible()
    await expect(full.locator('img')).toHaveCount(1)
  })

  test('should open the post when the visitor clicks its card (S02 AC01, AC03)', async ({
    page,
  }) => {
    const slug = `${tag}-open`
    await createPost(tag, slug, 'published', { title: `${tag} Open me` })

    await page.goto('/blog')
    await card(page, `${tag} Open me`)
      .getByRole('link', { name: `${tag} Open me` })
      .click()

    await expect(page).toHaveURL(new RegExp(`/blog/${slug}$`))
    await expect(page.getByRole('heading', { level: 1, name: `${tag} Open me` })).toBeVisible()
  })

  test('should open the page of a main navigation item from the Blog (S02 AC02)', async ({
    page,
  }) => {
    await page.goto('/blog')

    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click()

    await expect(page).toHaveURL(/\/$/)
  })

  test('should show a card without an image and keep the card width (S05 AC01, AC02)', async ({
    page,
  }) => {
    const withImage = `${tag}-with-image`
    await createPost(tag, withImage, 'published', {
      title: `${tag} With image`,
      publishedAt: '2099-03-03T00:00:00.000Z',
      featuredImage: mediaId,
    })
    await createPost(tag, `${tag}-no-image`, 'published', {
      title: `${tag} No image`,
      publishedAt: '2099-03-02T00:00:00.000Z',
    })

    await page.goto('/blog')

    const plain = card(page, `${tag} No image`)
    await expect(plain).toBeVisible()
    await expect(plain.locator('img')).toHaveCount(0)
    const [plainBox, imageBox] = await Promise.all([
      plain.boundingBox(),
      card(page, `${tag} With image`).boundingBox(),
    ])
    expect(plainBox?.width).toBe(imageBox?.width)
  })

  test('should add a post to the Blog when it is published (S06 AC01)', async ({ page }) => {
    const slug = `${tag}-late`
    // A post needs its content before it can be published.
    await createPost(tag, slug, 'draft', { title: `${tag} Late`, withContent: true })

    await setStatus(slug, 'published')
    await page.goto('/blog')

    await expect(card(page, `${tag} Late`)).toBeVisible()
  })

  test('should remove a post from the Blog when it is unpublished (S06 AC02)', async ({ page }) => {
    const slug = `${tag}-removed`
    await createPost(tag, slug, 'published', { title: `${tag} Removed` })

    await setStatus(slug, 'draft')
    await page.goto('/blog')

    await expect(card(page, `${tag} Removed`)).toHaveCount(0)
  })
})
