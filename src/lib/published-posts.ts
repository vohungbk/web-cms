import { cache } from 'react'
import { getPayload } from 'payload'

import { usableMedia } from '@/lib/usable-media'
import { isPreviewing } from '@/lib/preview'
import config from '@/payload.config'

const PUBLISHED = { _status: { equals: 'published' } } as const

// Posts on one page of the Blog (PUB-F04 Q1).
export const POSTS_PER_PAGE = 9

// Local API calls skip access rules, so the published filter is what keeps drafts private.
// Newest first (CMS-F04 R6). Every list of posts reads this same query.
const PUBLISHED_LIST = {
  collection: 'posts' as const,
  draft: false as const,
  // depth 1 loads the file of the featured image, which the cards show.
  depth: 1 as const,
  sort: ['-publishedAt', 'title', 'id'],
  select: {
    title: true,
    slug: true,
    excerpt: true,
    publishedAt: true,
    updatedAt: true,
    featuredImage: true,
  } as const,
  where: PUBLISHED,
}

// Any list of posts, such as a Featured posts block, builds on this.
// `limit` keeps only the newest posts, for example the latest 3 of a Featured posts block.
export async function findPublishedPosts(limit?: number) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    ...PUBLISHED_LIST,
    ...(limit ? { limit } : {}),
    pagination: false,
  })
  return docs
}

// One page of the Blog (PUB-F04-S03), 1-based.
export async function findPublishedPostsPage(page: number) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ ...PUBLISHED_LIST, limit: POSTS_PER_PAGE, page })
  return docs
}

// How many Blog pages the published posts fill. 0 when there is no published post.
export async function countPublishedPostPages() {
  const payload = await getPayload({ config })
  const { totalDocs } = await payload.find({
    collection: 'posts',
    draft: false,
    depth: 0,
    limit: 1,
    select: { slug: true },
    where: PUBLISHED,
  })
  return Math.ceil(totalDocs / POSTS_PER_PAGE)
}

// Cached per request: the page and its metadata both read the same post. While an administrator
// previews a draft (CMS-F10), it is the last saved draft instead, whatever its publication state.
export const findPublishedPost = cache(async (slug: string) => {
  const preview = await isPreviewing()
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'posts',
    draft: preview,
    // depth 1 loads the file of the featured image.
    depth: 1,
    limit: 1,
    select: {
      title: true,
      slug: true,
      excerpt: true,
      content: true,
      author: true,
      publishedAt: true,
      featuredImage: true,
      seo: true,
    },
    where: { ...(preview ? {} : PUBLISHED), slug: { equals: slug } },
  })
  const post = docs[0]
  // A deleted or incomplete file counts as no image (CMS-F04 E2).
  return post && { ...post, featuredImage: usableMedia(post.featuredImage) }
})
