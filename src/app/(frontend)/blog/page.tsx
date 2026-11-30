import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { PageIntro } from '@/components/AboutSections'
import { BlogPosts } from '@/components/BlogPosts'
import { BlogEmpty, BlogSkeleton } from '@/components/BlogStates'
import { BAND_INNER } from '@/components/HomeSections'
import { SiteContactCta } from '@/components/SiteContactCta'
import { parseBlogPage } from '@/lib/blog-page'
import { requireSection } from '@/lib/require-section'
import { countPublishedPostPages } from '@/lib/published-posts'

// Texts of the Figma Blog frame. The CMS has no field for them.
const INTRO = {
  eyebrow: 'Insights & ideas',
  heading: 'A fresh perspective on business.',
  subheading:
    'Practical advice and thoughtful ideas to help you make better decisions, simplify the everyday and plan what’s next.',
}

// Blog of the Figma Blog frames (PUB-F04): published posts, newest first, 9 per page. Reading
// "?page=" makes the page dynamic, so a published or unpublished post shows on the next request
// (S06). A page number that is not valid, or beyond the last page, is a real 404 (S03-AC02): the
// check runs before anything is streamed, which is why only the list sits inside Suspense.
export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>
}) {
  await requireSection('blog')
  const page = parseBlogPage((await searchParams).page)
  if (page === null) notFound()
  const totalPages = await countPublishedPostPages()
  if (page > Math.max(totalPages, 1)) notFound()

  return (
    <main>
      <PageIntro {...INTRO} bottom="pb-12 tablet:pb-16 desktop:pb-14" />
      <section className="px-4 pb-12 tablet:px-6 tablet:pb-16 desktop:px-10 desktop:pb-20">
        <div className={`${BAND_INNER} flex flex-col gap-8 desktop:gap-12`}>
          {totalPages === 0 ? (
            <BlogEmpty />
          ) : (
            <Suspense fallback={<BlogSkeleton />}>
              <BlogPosts page={page} totalPages={totalPages} />
            </Suspense>
          )}
        </div>
      </section>
      <SiteContactCta />
    </main>
  )
}
