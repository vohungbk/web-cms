import type { Metadata } from 'next'
import { Suspense } from 'react'

import { BlockRenderer } from '@/components/BlockRenderer'
import { HomeFallback } from '@/components/HomeFallback'
import { HomeFeaturedProjects } from '@/components/ProjectCards'
import { PageLoading } from '@/components/PageLoading'
import { SiteContactCta } from '@/components/SiteContactCta'
import { getEnv } from '@/lib/env'
import { HOME_SLUG } from '@/lib/home'
import { findPublishedPage } from '@/lib/published-pages'
import { buildMetadata, pageSeo } from '@/lib/seo'
import { getSiteSettings } from '@/lib/site-settings'

// Safety net. Saving Site Settings also refreshes this page at once (CMS-F07 R4), and publishing
// the Home page refreshes it too (src/hooks/revalidate-page.ts).
export const revalidate = 60

// Same rule as every page: the page's own SEO values win, empty ones fall back to Site Settings.
// The canonical address is the site root, never /home (PUB-F01 R7).
export async function generateMetadata(): Promise<Metadata> {
  const page = await findPublishedPage(HOME_SLUG)
  return buildMetadata(pageSeo(page, '/', getEnv().SERVER_URL))
}

// Home is a block-based CMS page (PUB-F01 Q1). Its hero is the first block and carries the h1, so
// the page title is not printed above it. Without a published Home page the safe fallback shows.
export default async function HomePage() {
  const page = await findPublishedPage(HOME_SLUG)
  if (!page) return <HomeFallback />
  const { sections } = await getSiteSettings()

  return (
    <main>
      <Suspense fallback={<PageLoading />}>
        <BlockRenderer blocks={page.layout} pageSlug={HOME_SLUG} home sections={sections} />
        {/* Featured projects follow the blocks. The section is left out unless Projects is on. */}
        {sections?.projects === true && <HomeFeaturedProjects />}
      </Suspense>
      <SiteContactCta />
    </main>
  )
}
