import { getPayload } from 'payload'

import { isPreviewing } from '@/lib/preview'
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

// The published copy of a page. While an administrator previews a draft (CMS-F10), it is the last
// saved draft instead, whatever its publication state.
export async function findPublishedPage(slug: string) {
  const preview = await isPreviewing()
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    draft: preview,
    // depth 1 loads the file of the SEO image and of the images in the blocks.
    depth: 1,
    limit: 1,
    select: { title: true, seo: true, layout: true },
    where: { ...(preview ? {} : PUBLISHED), slug: { equals: slug } },
  })
  return docs[0]
}
