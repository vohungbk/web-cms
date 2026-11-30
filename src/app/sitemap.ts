import type { MetadataRoute } from 'next'

import { getEnv } from '@/lib/env'
import { publicPath } from '@/lib/home'
import { findPublishedPages } from '@/lib/published-pages'
import { findPublishedPosts } from '@/lib/published-posts'
import { findServiceUrls } from '@/lib/services'
import { PROFILE_SLUG } from '@/lib/profile'
import { SERVICES_PAGE_SLUG } from '@/lib/services-page'
import { getSiteSettings } from '@/lib/site-settings'

export const revalidate = 60

const LOCAL_ORIGIN = 'http://localhost:3000'

// One sitemap file may hold 50,000 URLs at most. Keeping to it keeps the file valid, and the one
// address /sitemap.xml that robots.txt points to (PUB-F09-S08-AC06).
const SITEMAP_MAX_URLS = 50_000

async function readProjectUrls() {
  const { findProjectUrls } = await import('@/lib/published-projects')
  return findProjectUrls().catch((cause) => {
    throw new Error('The sitemap could not be built.', { cause })
  })
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { APP_ENV, SERVER_URL } = getEnv()
  // A sitemap with localhost links would mislead crawlers, so only local runs may fall back.
  if (!SERVER_URL && APP_ENV !== 'local') throw new Error('SERVER_URL is required for the sitemap')
  const origin = SERVER_URL ?? LOCAL_ORIGIN

  // A failed read must not send database details to the crawler. The cause stays on the server
  // (PUB-F09-S11-AC02).
  const [pages, posts, services, { sections }] = await Promise.all([
    findPublishedPages(),
    findPublishedPosts(),
    findServiceUrls(),
    getSiteSettings(),
  ]).catch((cause) => {
    throw new Error('The sitemap could not be built.', { cause })
  })

  // Projects are read only when the section is switched on, so a site without them never loads them.
  const projects = sections?.projects === true ? await readProjectUrls() : []

  return [
    // A section that is off leaves the sitemap with all of its addresses (PRT-F06-S04-AC03).
    ...pages
      .filter((page) => sections?.services !== false || page.slug !== SERVICES_PAGE_SLUG)
      .filter((page) => sections?.profile !== false || page.slug !== PROFILE_SLUG)
      .map((page) => ({
        url: `${origin}${publicPath(page.slug)}`,
        lastModified: page.updatedAt,
      })),
    ...(sections?.blog !== false
      ? posts.map((post) => ({ url: `${origin}/blog/${post.slug}`, lastModified: post.updatedAt }))
      : []),
    ...(sections?.services !== false
      ? services.map((service) => ({
          url: `${origin}/services/${service.slug}`,
          lastModified: service.updatedAt,
        }))
      : []),
    ...projects.map((project) => ({
      url: `${origin}/projects/${project.slug}`,
      lastModified: project.updatedAt,
    })),
  ].slice(0, SITEMAP_MAX_URLS)
}
