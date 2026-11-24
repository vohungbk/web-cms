import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PostDetail } from '@/components/PostDetail'
import { findPublishedPost } from '@/lib/published-posts'

// Safety net. Publishing also revalidates the path at once (src/hooks/revalidate-post.ts).
export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const post = await findPublishedPost(slug)
  return post ? { title: post.title, description: post.excerpt } : {}
}

// Post page (PUB-F05). A draft, an unpublished post or an unknown address is a 404. SEO belongs to PUB-F09.
export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await findPublishedPost(slug)
  if (!post) notFound()

  return (
    <main>
      <PostDetail post={post} />
    </main>
  )
}
