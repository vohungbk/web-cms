import Link from 'next/link'

import { formatPublishedDate } from '@/lib/format-date'
import { findPublishedPosts } from '@/lib/published-posts'

// Safety net. Publishing also revalidates the path at once (src/hooks/revalidate-post.ts).
export const revalidate = 60

// Minimal public list (CMS-F04-S08 AC02). The final Blog design belongs to PUB-F04.
export default async function BlogPage() {
  const posts = await findPublishedPosts()

  return (
    <main className="mx-auto max-w-site px-4 py-12 tablet:px-6 desktop:px-8">
      <h1 className="text-[2rem] leading-tight font-bold tablet:text-[2.75rem]">Blog</h1>
      {posts.length === 0 ? (
        <p className="mt-6 text-lg text-text-600">No posts yet.</p>
      ) : (
        <ul className="mt-8 flex flex-col gap-8">
          {posts.map((post) => (
            <li key={post.id}>
              <h2 className="text-2xl font-semibold">
                <Link href={`/blog/${post.slug}`} className="hover:text-primary-700">
                  {post.title}
                </Link>
              </h2>
              {post.publishedAt && (
                <p className="mt-1 text-text-600">
                  <time dateTime={post.publishedAt}>{formatPublishedDate(post.publishedAt)}</time>
                </p>
              )}
              <p className="mt-2 text-lg">{post.excerpt}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
