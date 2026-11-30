import { randomBytes } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { getPayload } from 'payload'
import sharp from 'sharp'

import config from '../../src/payload.config'

// PUB-F12-S04 (image delivery) and S03-AC02 (space reserved for images), with a large JPEG.
const tag = `e2e${randomBytes(3).toString('hex')}`
const WIDTH = 4000
const HEIGHT = 3000

let original: Buffer
let filename: string
let slug: string

test.beforeAll(async () => {
  // Random colour blocks, scaled up: large, but well under the 5 MB upload limit.
  original = await sharp(randomBytes(200 * 150 * 3), {
    raw: { width: 200, height: 150, channels: 3 },
  })
    .resize(WIDTH, HEIGHT, { kernel: 'nearest' })
    .jpeg({ quality: 90 })
    .toBuffer()
  const payload = await getPayload({ config })
  const media = await payload.create({
    collection: 'media',
    data: { alt: `${tag} large photo` },
    file: {
      data: original,
      mimetype: 'image/jpeg',
      name: `${tag}-large.jpg`,
      size: original.length,
    },
  })
  filename = String(media.filename)
  const created = await payload.create({
    collection: 'pages',
    data: {
      title: `${tag} photo`,
      slug: `${tag}-photo`,
      _status: 'published',
      layout: [
        {
          blockType: 'imageWithText',
          image: media.id,
          heading: `${tag} heading`,
          text: `${tag} text`,
          imagePosition: 'left',
        },
      ] as never,
    },
  })
  slug = created.slug
})

test.afterAll(async () => {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { like: tag } } })
  await payload.delete({ collection: 'media', where: { filename: { like: tag } } })
})

const photo = (page: Page) => page.getByRole('img', { name: `${tag} large photo` })

test('should offer resized copies through the image optimizer, never the original file (S04 AC01, AC03, AC04)', async ({
  page,
}) => {
  await page.goto(`/${slug}`)

  const src = (await photo(page).getAttribute('src')) ?? ''
  const srcset = (await photo(page).getAttribute('srcset')) ?? ''
  expect(src).toContain('/_next/image')
  expect(srcset).toContain('/_next/image')
  expect(`${src} ${srcset}`).not.toMatch(new RegExp(`(^|\\s)/api/media/file/${filename}`))
})

for (const [accept, type] of [
  ['image/avif,image/webp,*/*', 'image/avif'],
  ['image/webp,*/*', 'image/webp'],
]) {
  test(`should send ${type} to a browser that accepts it, smaller than the original (S04 AC01, AC02)`, async ({
    page,
    request,
  }) => {
    await page.goto(`/${slug}`)
    const srcset = (await photo(page).getAttribute('srcset')) ?? ''
    const small = srcset
      .split(',')
      .map((entry) => entry.trim().split(' '))
      .find(([, width]) => width === '640w')
    expect(small).toBeTruthy()

    const response = await request.get(small![0], { headers: { accept } })

    expect(response.headers()['content-type']).toBe(type)
    expect((await response.body()).length).toBeLessThan(original.length / 4)
  })
}

test('should set the size of the image, so the space is reserved before it loads (S04 AC05, S03 AC02)', async ({
  page,
}) => {
  await page.goto(`/${slug}`)

  await expect(photo(page)).toHaveAttribute('width', String(WIDTH))
  await expect(photo(page)).toHaveAttribute('height', String(HEIGHT))
})
