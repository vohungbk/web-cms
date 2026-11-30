import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { PageLoading } from '@/components/PageLoading'
import { PostDetail } from '@/components/PostDetail'
import { SiteContactCta } from '@/components/SiteContactCta'
import { getEnv } from '@/lib/env'
import { requireSection } from '@/lib/require-section'
import { findPublishedPost } from '@/lib/published-posts'
import { buildMetadata, postSeo } from '@/lib/seo'

// Safety net. Publishing also revalidates the path at once (src/hooks/revalidate-post.ts).
export const revalidate = 60

// The SEO values of the post win. Empty ones fall back to the title, the excerpt and the featured
// image, then to the Site Settings defaults (PUB-F05-S07).
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const post = await findPublishedPost(slug)
  return post ? buildMetadata(postSeo(post, getEnv().SERVER_URL)) : {}
}

// Post page (PUB-F05). A draft, an unpublished post or an unknown address is a 404. The check runs
// before the placeholder, so the status is 404 and not 200 (see PageLoading).
export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireSection('blog')
  const { slug } = await params
  const post = await findPublishedPost(slug)
  if (!post) notFound()

  return (
    <main>
      <Suspense fallback={<PageLoading />}>
        <PostDetail post={post} />
      </Suspense>
      <SiteContactCta />
    </main>
  )
}
