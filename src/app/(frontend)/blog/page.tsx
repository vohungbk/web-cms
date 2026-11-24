import { PageIntro } from '@/components/AboutSections'
import { BAND_INNER, CARD_LIST, PostCard } from '@/components/HomeSections'
import { findPublishedPosts } from '@/lib/published-posts'

// Safety net. Publishing also revalidates the path at once (src/hooks/revalidate-post.ts), so a
// published or unpublished post shows within 60 seconds at the latest (PUB-F04-S06).
export const revalidate = 60

const NO_POSTS_MESSAGE = 'No posts yet.'

// Texts of the Figma Blog frame. The CMS has no field for them.
const INTRO = {
  eyebrow: 'Insights & ideas',
  heading: 'A fresh perspective on business.',
  subheading:
    'Practical advice and thoughtful ideas to help you make better decisions, simplify the everyday and plan what’s next.',
}

// Blog of the Figma Blog frames (PUB-F04-S01): the published posts, newest first, as cards. The
// list has no draft state to leak, because findPublishedPosts reads published posts only. Cards are
// 3 across from 1024 px, 2 from 640 px and 1 below. Rows are 32 px apart on desktop, 24 px elsewhere.
export default async function BlogPage() {
  const posts = await findPublishedPosts()

  return (
    <main>
      <PageIntro {...INTRO} bottom="pb-12 tablet:pb-16 desktop:pb-14" />
      <section className="px-4 pb-12 tablet:px-6 tablet:pb-16 desktop:px-10 desktop:pb-20">
        <div className={BAND_INNER}>
          {posts.length === 0 ? (
            <p className="text-base leading-[1.625rem] text-text-600">{NO_POSTS_MESSAGE}</p>
          ) : (
            <ul className={`${CARD_LIST} desktop:gap-y-8`}>
              {posts.map((post) => (
                <PostCard key={post.id} post={post} testId="blog-post-item" underHeading={false} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  )
}
