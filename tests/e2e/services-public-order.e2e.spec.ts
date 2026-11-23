import { randomBytes } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { findAllServices, findFeaturedServices } from '../../src/lib/services'
import type { Service } from '../../src/payload-types'

// The public Services page and the Home featured section come with PUB-F03 and PUB-F01. Until
// then the lists they will use are checked here, through the same functions.

// Unique per run, so the specs never clash with real services. Every title and slug starts with it.
const tag = `e2e${randomBytes(3).toString('hex')}`

// A valid 1x1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

test.afterEach(async () => {
  const payload = await getPayload({ config })
  // Services first: they point at media.
  await payload.delete({ collection: 'services', where: { slug: { like: tag } } })
  await payload.delete({ collection: 'media', where: { filename: { like: tag } } })
})

async function createService(
  name: string,
  data: Partial<Pick<Service, 'sortOrder' | 'isFeatured' | 'image'>> = {},
) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'services',
    data: {
      title: `${tag} ${name}`,
      slug: `${tag}-${name}`,
      summary: 'A summary.',
      sortOrder: 0,
      ...data,
    },
  })
}

async function seedMedia(name: string) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'media',
    data: { alt: 'Test image' },
    file: { data: PNG, mimetype: 'image/png', name: `${tag}-${name}.png`, size: PNG.length },
  })
}

// Real services may exist, so only the ones this run created are looked at.
const ownTitles = async (find: typeof findAllServices) =>
  (await find()).map((s) => s.title).filter((title) => title.startsWith(tag))

const titles = (...names: string[]) => names.map((name) => `${tag} ${name}`)

test.describe('CMS-F05-S04-AC03 and AC06: the list follows the sort order', () => {
  test('should list the lowest sort order first', async () => {
    await createService('c', { sortOrder: 30 })
    await createService('a', { sortOrder: 10 })
    await createService('b', { sortOrder: 20 })

    expect(await ownTitles(findAllServices)).toEqual(titles('a', 'b', 'c'))
  })

  test('should put a negative sort order before 0', async () => {
    await createService('zero')
    await createService('minus', { sortOrder: -1 })

    expect(await ownTitles(findAllServices)).toEqual(titles('minus', 'zero'))
  })

  test('should show the new order after the sort order changes', async () => {
    const first = await createService('first', { sortOrder: 1 })
    await createService('second', { sortOrder: 2 })
    expect(await ownTitles(findAllServices)).toEqual(titles('first', 'second'))

    const payload = await getPayload({ config })
    await payload.update({ collection: 'services', id: first.id, data: { sortOrder: 3 } })

    expect(await ownTitles(findAllServices)).toEqual(titles('second', 'first'))
  })
})

test.describe('CMS-F05-S04-AC04: services with the same sort order', () => {
  test('should order them by title', async () => {
    await createService('b', { sortOrder: 5 })
    await createService('a', { sortOrder: 5 })
    await createService('c', { sortOrder: 5 })

    expect(await ownTitles(findAllServices)).toEqual(titles('a', 'b', 'c'))
  })
})

test.describe('CMS-F05-S05-AC02 and AC03: featured services', () => {
  test('should list only featured services, in sort order', async () => {
    await createService('plain', { sortOrder: 1 })
    await createService('star-b', { sortOrder: 3, isFeatured: true })
    await createService('star-a', { sortOrder: 2, isFeatured: true })

    expect(await ownTitles(findFeaturedServices)).toEqual(titles('star-a', 'star-b'))
  })

  test('should leave out services that are not featured', async () => {
    await createService('plain')

    expect(await ownTitles(findFeaturedServices)).toEqual([])
  })

  test('should list a service again after it is unmarked and marked', async () => {
    const service = await createService('toggle', { isFeatured: true })
    const payload = await getPayload({ config })

    await payload.update({ collection: 'services', id: service.id, data: { isFeatured: false } })
    expect(await ownTitles(findFeaturedServices)).toEqual([])

    await payload.update({ collection: 'services', id: service.id, data: { isFeatured: true } })
    expect(await ownTitles(findFeaturedServices)).toEqual(titles('toggle'))
  })
})

test.describe('CMS-F05-S06-AC02 and AC03: services without an image', () => {
  test('should return the image of a service that has one', async () => {
    const media = await seedMedia('has')
    await createService('with', { image: media.id })

    const [service] = (await findAllServices()).filter((s) => s.title === `${tag} with`)

    expect(service.image).toMatchObject({ id: media.id })
  })

  test('should return no image when the file is deleted from Media', async () => {
    const media = await seedMedia('gone')
    await createService('orphan', { image: media.id })
    const payload = await getPayload({ config })

    await payload.delete({ collection: 'media', id: media.id })

    const [service] = (await findAllServices()).filter((s) => s.title === `${tag} orphan`)
    expect(service).toBeDefined()
    expect(service.image).toBeNull()
  })
})
