import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { BlockRenderer } from '@/components/BlockRenderer'
import { PageLoading } from '@/components/PageLoading'
import { SiteContactCta } from '@/components/SiteContactCta'
import { ABOUT_SLUG } from '@/lib/about'
import { HOME_SLUG, publicPath } from '@/lib/home'
import { LANDING_SLUG } from '@/lib/landing'
import { PROFILE_SLUG } from '@/lib/profile'
import { requireSection } from '@/lib/require-section'
import { findPublishedPage } from '@/lib/published-pages'
import { getEnv } from '@/lib/env'
import { buildMetadata, pageSeo } from '@/lib/seo'
import { getSiteSettings } from '@/lib/site-settings'

// Safety net. Publishing also revalidates the path at once (src/hooks/revalidate-page.ts).
export const revalidate = 60

// A page's own SEO values win. Empty ones fall back to the Site Settings defaults (CMS-F08 R2).
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const page = await findPublishedPage(slug)
  return buildMetadata(pageSeo(page, publicPath(slug), getEnv().SERVER_URL))
}

export default async function PublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = await findPublishedPage(slug)
  // Home is served at the site root only, so /home is not a second copy of it (PUB-F01 R7).
  if (!page || slug === HOME_SLUG) notFound()
  // The Profile page is hidden, even by its address, while its section is off (PRT-F06).
  if (slug === PROFILE_SLUG) await requireSection('profile')
  const { sections } = await getSiteSettings()

  // About has no title above the blocks: its introduction carries the h1 (PUB-F02).
  if (slug === ABOUT_SLUG) {
    return (
      <main>
        <Suspense fallback={<PageLoading />}>
          <BlockRenderer
            blocks={page.layout}
            pageSlug={slug}
            about={{ title: page.title }}
            sections={sections}
          />
        </Suspense>
        <SiteContactCta />
      </main>
    )
  }

  // The Landing page has no title above the blocks either: its hero carries the h1 (PUB-F07). The
  // Profile page has no design of its own yet and uses the same layout (PRT-F01).
  if (slug === LANDING_SLUG || slug === PROFILE_SLUG) {
    return (
      <main>
        <Suspense fallback={<PageLoading />}>
          <BlockRenderer
            blocks={page.layout}
            pageSlug={slug}
            landing={{ title: page.title }}
            sections={sections}
          />
        </Suspense>
        <SiteContactCta />
      </main>
    )
  }

  // The call to action is a full-width band, so it sits outside the padded column of this page.
  return (
    <>
      <main className="mx-auto max-w-site px-4 py-12 tablet:px-6 desktop:px-8">
        <h1 className="text-[2rem] leading-tight font-bold tablet:text-[2.75rem]">{page.title}</h1>
        <Suspense fallback={<PageLoading />}>
          <BlockRenderer blocks={page.layout} pageSlug={slug} sections={sections} />
        </Suspense>
      </main>
      <SiteContactCta />
    </>
  )
}
