import { cache } from 'react'
import { getPayload } from 'payload'

import { usableMedia } from '@/lib/usable-media'
import config from '@/payload.config'

const PUBLISHED = { _status: { equals: 'published' } } as const

// Local API calls skip access rules, so the published filter is what keeps drafts private.
// Newest first (CMS-F04 R6). Any list of posts, such as a Featured posts block, builds on this.
// `limit` keeps only the newest posts, for example the latest 3 of a Featured posts block.
export async function findPublishedPosts(limit?: number) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'posts',
    draft: false,
    // depth 1 loads the file of the featured image, which the Home cards show.
    depth: 1,
    ...(limit ? { limit } : {}),
    pagination: false,
    sort: ['-publishedAt', 'title', 'id'],
    select: {
      title: true,
      slug: true,
      excerpt: true,
      publishedAt: true,
      updatedAt: true,
      featuredImage: true,
    },
    where: PUBLISHED,
  })
  return docs
}

// Cached per request: the page and its metadata both read the same post.
export const findPublishedPost = cache(async (slug: string) => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'posts',
    draft: false,
    // depth 1 loads the file of the featured image.
    depth: 1,
    limit: 1,
    select: {
      title: true,
      excerpt: true,
      content: true,
      author: true,
      publishedAt: true,
      featuredImage: true,
    },
    where: { ...PUBLISHED, slug: { equals: slug } },
  })
  const post = docs[0]
  // A deleted or incomplete file counts as no image (CMS-F04 E2).
  return post && { ...post, featuredImage: usableMedia(post.featuredImage) }
})
