import { BlogPagination } from '@/components/BlogPagination'
import { BLOG_LIST, BlogEmpty } from '@/components/BlogStates'
import { PostCard } from '@/components/HomeSections'
import { findPublishedPostsPage } from '@/lib/published-posts'

// The posts of one Blog page and the pagination under them (PUB-F04-S01, S03). The page puts this
// inside Suspense, so the skeleton shows while the posts load. A post unpublished after the page
// count was read leaves an empty page: show the empty state, not a blank list.
export async function BlogPosts({ page, totalPages }: { page: number; totalPages: number }) {
  const posts = await findPublishedPostsPage(page)
  if (posts.length === 0) return <BlogEmpty />
  return (
    <>
      <ul className={BLOG_LIST}>
        {posts.map((post) => (
          <PostCard key={post.id} post={post} testId="blog-post-item" underHeading={false} />
        ))}
      </ul>
      <BlogPagination page={page} totalPages={totalPages} />
    </>
  )
}
