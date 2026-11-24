import { getPayload } from 'payload'

import config from '@/payload.config'

const PUBLISHED = { _status: { equals: 'published' } } as const

// Local API calls skip access rules, so the published filter is what keeps drafts private.
export async function findPublishedPages() {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    draft: false,
    depth: 0,
    pagination: false,
    select: { slug: true, updatedAt: true },
    where: PUBLISHED,
  })
  return docs
}

export async function findPublishedPage(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    draft: false,
    // depth 1 loads the file of the SEO image and of the images in the blocks.
    depth: 1,
    limit: 1,
    select: { title: true, seo: true, layout: true },
    where: { ...PUBLISHED, slug: { equals: slug } },
  })
  return docs[0]
}
