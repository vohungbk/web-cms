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

/** Featured services only, in the same order. Empty when none is featured (CMS-F05-S05 R8, E4). */
export const findFeaturedServices = () => findServices({ isFeatured: { equals: true } })
