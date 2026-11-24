import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'

// PUB-F05-S01 (Read post content), S02 (Featured image), S03 (Date and author), S06 (Return to Blog)
// and S08 (Long content). Every post of this run starts with the tag, and the spec deletes them.
const tag = `e2e${randomBytes(3).toString('hex')}`
const DESKTOP = { width: 1280, height: 800 }
const MOBILE = { width: 375, height: 812 }
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const IMAGE_ALT = `${tag} team photo`
const LONG_WORD = `${tag}${'x'.repeat(220)}`

let mediaId: number

const text = (value: string, format = 0) => ({
  type: 'text',
  version: 1,
  text: value,
  format,
  mode: 'normal',
  style: '',
  detail: 0,
})
const block = (type: string, children: unknown[], extra: Record<string, unknown> = {}) => ({
  type,
  version: 1,
  format: '',
  indent: 0,
  direction: 'ltr',
  children,
  ...extra,
})
const doc = (...children: unknown[]) =>
  ({
    root: { type: 'root', version: 1, format: '', indent: 0, direction: 'ltr', children },
  }) as never

const FORMATTED = doc(
  block('paragraph', [text(`${tag} opening paragraph`)]),
  block('heading', [text(`${tag} A heading`)], { tag: 'h2' }),
  block('paragraph', [text(`${tag} bold`, 1), text(' and '), text(`${tag} italic`, 2)]),
  block('paragraph', [text(`${tag} centered`)], { format: 'center' }),
  block('list', [block('listitem', [text(`${tag} first item`)], { value: 1 })], {
    listType: 'bullet',
    tag: 'ul',
    start: 1,
  }),
  block('quote', [text(`${tag} a quote`)]),
)

async function createPost(
  slug: string,
  status: 'draft' | 'published',
  extra: {
    title?: string
    author?: string
    publishedAt?: string
    featuredImage?: number
    content?: never
  } = {},
) {
  const payload = await getPayload({ config })
  await payload.create({
    collection: 'posts',
    data: {
      title: extra.title ?? `${tag} ${slug}`,
      slug,
      excerpt: `${tag} excerpt of ${slug}`,
      content: extra.content ?? doc(block('paragraph', [text(`${tag} body of ${slug}`)])),
      _status: status,
      publishedAt: extra.publishedAt ?? '2026-10-21T00:00:00.000Z',
      ...(extra.author ? { author: extra.author } : {}),
      ...(extra.featuredImage ? { featuredImage: extra.featuredImage } : {}),
    },
  })
}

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

const article = (page: Page) => page.locator('article')
const overflowsSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)

test.describe('visitor', () => {
  test.use({ viewport: DESKTOP })

  test('should show the title as the main heading of a published post (S01 AC01)', async ({
    page,
  }) => {
    await createPost(`${tag}-title`, 'published', { title: `${tag} Main heading` })

    await page.goto(`/blog/${tag}-title`)

    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 1, name: `${tag} Main heading` })).toBeVisible()
  })

  test('should answer not found for a draft post (S01 AC01)', async ({ request }) => {
    await createPost(`${tag}-draft`, 'draft')

    expect((await request.get(`/blog/${tag}-draft`)).status()).toBe(404)
  })

  test('should show the full content of a post (S01 AC02)', async ({ page }) => {
    await createPost(`${tag}-full`, 'published', { content: FORMATTED })

    await page.goto(`/blog/${tag}-full`)

    await expect(article(page).getByText(`${tag} opening paragraph`)).toBeVisible()
    await expect(article(page).getByText(`${tag} first item`)).toBeVisible()
    await expect(article(page).getByText(`${tag} a quote`)).toBeVisible()
  })

  test('should show the content formatted as it was written (S01 AC03)', async ({ page }) => {
    await createPost(`${tag}-format`, 'published', { content: FORMATTED })

    await page.goto(`/blog/${tag}-format`)

    await expect(
      article(page).getByRole('heading', { level: 2, name: `${tag} A heading` }),
    ).toBeVisible()
    await expect(article(page).locator('strong', { hasText: `${tag} bold` })).toBeVisible()
    await expect(article(page).locator('em', { hasText: `${tag} italic` })).toBeVisible()
    await expect(article(page).locator('ul li', { hasText: `${tag} first item` })).toBeVisible()
    await expect(article(page).locator('blockquote', { hasText: `${tag} a quote` })).toBeVisible()
    await expect(article(page).getByText(`${tag} centered`)).toHaveCSS('text-align', 'center')
  })

  test('should show an image placed in the content (S01 AC03)', async ({ page }) => {
    await createPost(`${tag}-inline`, 'published', {
      content: doc(block('paragraph', [text(`${tag} before the image`)]), {
        type: 'upload',
        version: 3,
        id: 'u1',
        relationTo: 'media',
        value: mediaId,
        fields: null,
      }),
    })

    await page.goto(`/blog/${tag}-inline`)

    await expect(article(page).getByAltText(IMAGE_ALT)).toBeVisible()
  })

  test('should show the featured image with its alt text (S02 AC01)', async ({ page }) => {
    await createPost(`${tag}-image`, 'published', { featuredImage: mediaId })

    await page.goto(`/blog/${tag}-image`)

    await expect(article(page).getByAltText(IMAGE_ALT)).toBeVisible()
  })

  test('should show no image area and keep the layout when the post has no image (S02 AC02, AC03, AC04)', async ({
    page,
  }) => {
    await createPost(`${tag}-with`, 'published', { featuredImage: mediaId })
    await createPost(`${tag}-without`, 'published')

    await page.goto(`/blog/${tag}-with`)
    const columnWith = await article(page).getByText(`${tag} body of ${tag}-with`).boundingBox()
    await page.goto(`/blog/${tag}-without`)
    const columnWithout = await article(page)
      .getByText(`${tag} body of ${tag}-without`)
      .boundingBox()

    await expect(article(page).locator('img')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(columnWithout?.width).toBe(columnWith?.width)
    expect(columnWithout?.x).toBe(columnWith?.x)
  })

  test('should show the date as "21 Oct 2026" and the author (S03 AC01, AC02, AC03)', async ({
    page,
  }) => {
    await createPost(`${tag}-meta`, 'published', {
      author: 'Alex Morgan',
      publishedAt: '2026-10-21T00:00:00.000Z',
    })

    await page.goto(`/blog/${tag}-meta`)

    await expect(article(page).getByText('21 Oct 2026')).toBeVisible()
    await expect(article(page).getByText('By Alex Morgan')).toBeVisible()
  })

  test('should show no author when the post has none (S03 AC04)', async ({ page }) => {
    await createPost(`${tag}-noauthor`, 'published')

    await page.goto(`/blog/${tag}-noauthor`)

    await expect(article(page).getByText('21 Oct 2026')).toBeVisible()
    await expect(article(page).getByText(/^By /)).toHaveCount(0)
  })

  test('should open the Blog when the visitor clicks Back to blog (S06 AC01, AC03)', async ({
    page,
  }) => {
    await createPost(`${tag}-back`, 'published')

    await page.goto(`/blog/${tag}-back`)
    await expect(page.getByRole('link', { name: /Back to blog/ })).toHaveCount(2)
    await page
      .getByRole('link', { name: /Back to blog/ })
      .last()
      .click()

    await expect(page).toHaveURL(/\/blog$/)
  })

  test('should open the page of a main navigation item from a post (S06 AC02)', async ({
    page,
  }) => {
    await createPost(`${tag}-nav`, 'published')

    await page.goto(`/blog/${tag}-nav`)
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click()

    await expect(page).toHaveURL(/\/$/)
  })
})

test.describe('visitor with a very long post', () => {
  const longContent = doc(
    ...Array.from({ length: 60 }, (_, index) =>
      block('paragraph', [
        text(`${tag} paragraph ${index} ${'lorem ipsum dolor sit amet '.repeat(12)}`),
      ]),
    ),
    block('paragraph', [text(LONG_WORD)]),
  )

  for (const [name, viewport] of [
    ['desktop', DESKTOP],
    ['mobile', MOBILE],
  ] as const) {
    test(`should stay readable and not scroll sideways on ${name} (S08 AC01, AC02, AC03)`, async ({
      page,
    }) => {
      await createPost(`${tag}-long-${name}`, 'published', {
        title: `${tag} ${LONG_WORD}`,
        content: longContent,
      })
      await page.setViewportSize(viewport)

      await page.goto(`/blog/${tag}-long-${name}`)

      await expect(article(page).getByText(LONG_WORD, { exact: true }).last()).toBeVisible()
      expect(await overflowsSideways(page)).toBe(false)
      const body = await article(page).getByText(`${tag} paragraph 0`).boundingBox()
      expect(body!.x + body!.width).toBeLessThanOrEqual(viewport.width)
    })
  }
})
