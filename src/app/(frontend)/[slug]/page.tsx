import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { BlockRenderer } from '@/components/BlockRenderer'
import { PageLoading } from '@/components/PageLoading'
import { HOME_SLUG } from '@/lib/home'
import { findPublishedPage } from '@/lib/published-pages'
import { getEnv } from '@/lib/env'
import { buildMetadata, resolveCanonical } from '@/lib/seo'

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
  return buildMetadata({
    title: page?.seo?.title,
    description: page?.seo?.description,
    image: page?.seo?.image,
    canonicalUrl: resolveCanonical(page?.seo?.canonicalUrl, slug, getEnv().SERVER_URL),
  })
}

export default async function PublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = await findPublishedPage(slug)
  // Home is served at the site root only, so /home is not a second copy of it (PUB-F01 R7).
  if (!page || slug === HOME_SLUG) notFound()

  return (
    <main className="mx-auto max-w-site px-4 py-12 tablet:px-6 desktop:px-8">
      <h1 className="text-[2rem] leading-tight font-bold tablet:text-[2.75rem]">{page.title}</h1>
      <Suspense fallback={<PageLoading />}>
        <BlockRenderer blocks={page.layout} pageSlug={slug} />
      </Suspense>
    </main>
  )
}
