import type { MetadataRoute } from 'next'

import { getEnv } from '@/lib/env'
import { publicPath } from '@/lib/home'
import { findPublishedPages } from '@/lib/published-pages'
import { findPublishedPosts } from '@/lib/published-posts'

export const revalidate = 60

const LOCAL_ORIGIN = 'http://localhost:3000'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { APP_ENV, SERVER_URL } = getEnv()
  // A sitemap with localhost links would mislead crawlers, so only local runs may fall back.
  if (!SERVER_URL && APP_ENV !== 'local') throw new Error('SERVER_URL is required for the sitemap')
  const origin = SERVER_URL ?? LOCAL_ORIGIN
  const [pages, posts] = await Promise.all([findPublishedPages(), findPublishedPosts()])
  return [
    ...pages.map((page) => ({
      url: `${origin}${publicPath(page.slug)}`,
      lastModified: page.updatedAt,
    })),
    ...posts.map((post) => ({ url: `${origin}/blog/${post.slug}`, lastModified: post.updatedAt })),
  ]
}
