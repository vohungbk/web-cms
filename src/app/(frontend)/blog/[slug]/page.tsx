import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'

import { MediaImage } from '@/components/MediaImage'
import { headingConverters } from '@/lib/rich-text-headings'
import { formatPublishedDate } from '@/lib/format-date'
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

// Minimal public post page (CMS-F04-S08 AC05). The final design and SEO belong to PUB-F05.
export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await findPublishedPost(slug)
  if (!post) notFound()

  return (
    <main className="mx-auto max-w-site px-4 py-12 tablet:px-6 desktop:px-8">
      <article>
        <h1 className="text-[2rem] leading-tight font-bold tablet:text-[2.75rem]">{post.title}</h1>
        <p className="mt-2 text-text-600">
          {post.publishedAt && (
            <time dateTime={post.publishedAt}>{formatPublishedDate(post.publishedAt)}</time>
          )}
          {post.publishedAt && post.author ? ' · ' : null}
          {post.author}
        </p>
        {post.featuredImage && (
          <div className="mt-8">
            <MediaImage media={post.featuredImage} />
          </div>
        )}
        {post.content && (
          <div className="mt-8 text-lg">
            <RichText
              data={post.content}
              converters={({ defaultConverters }) => ({
                ...defaultConverters,
                ...headingConverters,
              })}
            />
          </div>
        )}
      </article>
    </main>
  )
}
