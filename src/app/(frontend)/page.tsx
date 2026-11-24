import type { Metadata } from 'next'
import { Suspense } from 'react'

import { BlockRenderer } from '@/components/BlockRenderer'
import { HomeFallback } from '@/components/HomeFallback'
import { PageLoading } from '@/components/PageLoading'
import { getEnv } from '@/lib/env'
import { HOME_SLUG } from '@/lib/home'
import { findPublishedPage } from '@/lib/published-pages'
import { buildMetadata, resolveCanonical } from '@/lib/seo'

// Safety net. Saving Site Settings also refreshes this page at once (CMS-F07 R4), and publishing
// the Home page refreshes it too (src/hooks/revalidate-page.ts).
export const revalidate = 60

// Same rule as every page: the page's own SEO values win, empty ones fall back to Site Settings.
// The canonical address is the site root, never /home (PUB-F01 R7).
export async function generateMetadata(): Promise<Metadata> {
  const page = await findPublishedPage(HOME_SLUG)
  return buildMetadata({
    title: page?.seo?.title,
    description: page?.seo?.description,
    image: page?.seo?.image,
    canonicalUrl: resolveCanonical(page?.seo?.canonicalUrl, '', getEnv().SERVER_URL),
  })
}

// Home is a block-based CMS page (PUB-F01 Q1). Its hero is the first block and carries the h1, so
// the page title is not printed above it. Without a published Home page the safe fallback shows.
export default async function HomePage() {
  const page = await findPublishedPage(HOME_SLUG)
  if (!page) return <HomeFallback />

  return (
    <main>
      <Suspense fallback={<PageLoading />}>
        <BlockRenderer blocks={page.layout} pageSlug={HOME_SLUG} home />
      </Suspense>
    </main>
  )
}
