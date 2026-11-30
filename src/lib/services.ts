import { cache } from 'react'
import { getPayload } from 'payload'

import { usableMedia } from '@/lib/usable-media'
import config from '@/payload.config'

// Lowest sort order first (R7). Same number: title, then id, so the order never changes between
// two reads (E2). The same sort backs the admin list through the collection's defaultSort.
const PUBLIC_ORDER = ['sortOrder', 'title', 'id']

// Services have no draft state (Q1), so every service is public. Local API calls skip access
// rules, so only the fields a public list needs are selected.
async function findServices(where?: { isFeatured: { equals: true } }) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'services',
    // depth 1 loads the file of the image.
    depth: 1,
    pagination: false,
    sort: PUBLIC_ORDER,
    select: { title: true, slug: true, summary: true, image: true, isFeatured: true },
    ...(where ? { where } : {}),
  })
  // A deleted or incomplete file counts as no image (E5).
  return docs.map((service) => ({ ...service, image: usableMedia(service.image) }))
}

/** All services in the order the public lists show them (CMS-F05-S04 R7, E2). */
export const findAllServices = () => findServices()

/** The address and the last change of every service, for the sitemap (PUB-F09-S08-AC03). */
export async function findServiceUrls() {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'services',
    depth: 0,
    pagination: false,
    sort: PUBLIC_ORDER,
    select: { slug: true, updatedAt: true },
  })
  return docs
}

/** Featured services only, in the same order. Empty when none is featured (CMS-F05-S05 R8, E4). */
export const findFeaturedServices = () => findServices({ isFeatured: { equals: true } })

/**
 * One service by its slug, for the detail page (PUB-F03-S05). Services have no draft state, so
 * every service in the CMS is public. A deleted service is simply not found. Cached per request,
 * because the page and its metadata read the same service.
 */
export const findService = cache(async (slug: string) => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'services',
    // depth 1 loads the file of the image.
    depth: 1,
    limit: 1,
    select: { title: true, slug: true, summary: true, description: true, image: true },
    where: { slug: { equals: slug } },
  })
  const service = docs[0]
  // A deleted or incomplete file counts as no image (CMS-F05 E5).
  return service && { ...service, image: usableMedia(service.image) }
})
