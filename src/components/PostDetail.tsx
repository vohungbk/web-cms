import Link from 'next/link'

import { PAGE_H1 } from '@/components/AboutSections'
import { BAND_INNER } from '@/components/HomeSections'
import { MediaImage } from '@/components/MediaImage'
import { PostContent } from '@/components/PostContent'
import { isEmptyRichText } from '@/lib/blocks'
import { formatShortDate } from '@/lib/format-date'
import { TEXT_LINK } from '@/lib/link-styles'
import type { findPublishedPost } from '@/lib/published-posts'

type Post = NonNullable<Awaited<ReturnType<typeof findPublishedPost>>>

// The Figma design has this link above the title and again under the post (PUB-F05-S06).
function BackToBlog() {
  return (
    <Link href="/blog" className={`${TEXT_LINK} self-start`}>
      <span aria-hidden="true">&larr;</span>
      Back to blog
    </Link>
  )
}

// Post page of the Figma Blog detail frames (PUB-F05-S01, S02, S03, S06, S08): back link, the title
// as the h1, the date and the author, the image, then the content in a 680 px column from 1024 px.
// Sideways padding is 16, 24 from 640 px and 40 from 1024 px. The category label, the summary line
// and the reading time of the frames have no place in the acceptance criteria, so they are not
// drawn. A post without an image or an author just leaves them out and the layout stays the same.
export function PostDetail({ post }: { post: Post }) {
  const { content, featuredImage: image, publishedAt, author } = post
  return (
    <article>
      <header className="px-4 py-12 tablet:px-6 tablet:py-16 desktop:px-10 desktop:pt-12 desktop:pb-10">
        <div className={`${BAND_INNER} flex flex-col gap-8`}>
          <BackToBlog />
          <div className="flex flex-col items-center gap-5 text-center">
            <h1 className={`${PAGE_H1} max-w-[62.25rem]`}>{post.title}</h1>
            {(publishedAt || author) && (
              <p className="flex flex-wrap justify-center gap-x-4 text-sm leading-[1.3125rem] text-text-600">
                {publishedAt && <time dateTime={publishedAt}>{formatShortDate(publishedAt)}</time>}
                {publishedAt && author && <span aria-hidden="true">/</span>}
                {author && <span>By {author}</span>}
              </p>
            )}
          </div>
          {image && (
            <div className="aspect-video overflow-hidden rounded-card desktop:aspect-auto desktop:h-[28.5rem] [&_img]:size-full [&_img]:object-cover">
              <MediaImage
                media={{ ...image, caption: null }}
                sizes="(min-width: 1280px) 1200px, 100vw"
                priority
              />
            </div>
          )}
        </div>
      </header>
      <div className="px-4 pb-12 tablet:px-6 tablet:pb-16 desktop:px-10 desktop:pt-6 desktop:pb-20">
        <div className="mx-auto flex flex-col gap-8 desktop:max-w-[42.5rem] desktop:gap-7">
          {content && !isEmptyRichText(content) && <PostContent data={content} />}
          <BackToBlog />
        </div>
      </div>
    </article>
  )
}
