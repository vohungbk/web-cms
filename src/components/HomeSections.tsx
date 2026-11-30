import Link from 'next/link'
import type { ReactNode } from 'react'

import { MediaImage } from '@/components/MediaImage'
import { formatPublishedDate } from '@/lib/format-date'
import { TOUCH_TARGET } from '@/lib/link-styles'
import { findPublishedPosts } from '@/lib/published-posts'
import { findFeaturedServices, findAllServices } from '@/lib/services'
import { usableMedia } from '@/lib/usable-media'
import type { Page } from '@/payload-types'

type Block = NonNullable<Page['layout']>[number]
type BlockOf<T extends Block['blockType']> = Extract<Block, { blockType: T }>

// Band padding of the Figma Home sections: 48 / 16 on mobile, 64 / 24 from 640 px, and 40 sideways
// from 1024 px. The content inside is 1200 px wide (max-w-site), so it lines up with the 1280 px frame.
export const BAND_PADDING = 'px-4 py-12 tablet:px-6 tablet:py-16 desktop:px-10'
export const BAND_INNER = 'mx-auto max-w-site'

// Featured services and Latest insights bands are 80 px high at the top and bottom on desktop.
export const SECTION_BAND = `${BAND_PADDING} desktop:py-20`

// The latest 3 published posts (PUB-F01 Q2).
export const FEATURED_POSTS_COUNT = 3

// Heading of a Home section: Heading Mobile/H2 26/31, then H2 32/38 from 640 px.
export const SECTION_HEADING =
  'text-[1.625rem] leading-[1.9375rem] font-bold text-balance tablet:text-[2rem] tablet:leading-[2.375rem]'

// Inner column of a Rich text band: body 17/27 (18/29 from 640 px) and Figma H2 headings inside it.
export const RICH_TEXT_BAND_INNER = `${BAND_INNER} flex flex-col gap-5 text-[1.0625rem] leading-[1.6875rem] text-text-600 tablet:text-lg tablet:leading-[1.8125rem] [&_h2]:text-[1.625rem] [&_h2]:leading-[1.9375rem] [&_h2]:font-bold [&_h2]:text-text-900 tablet:[&_h2]:text-[2rem] tablet:[&_h2]:leading-[2.375rem] [&_:is(ul,ol)]:flex [&_:is(ul,ol)]:flex-col [&_:is(ul,ol)]:gap-2 [&_:is(ul,ol)]:pl-6 [&_ul]:list-disc [&_ol]:list-decimal`

// Card grid: one column, two from 640 px, three from 1024 px. Cards are 384 px wide with a 24 px gap.
const CARD_GRID = 'grid gap-6 tablet:grid-cols-2 desktop:grid-cols-3'
// Cards keep their own height on tablet and stretch to the tallest one on desktop.
export const CARD_LIST = `${CARD_GRID} tablet:items-start desktop:items-stretch`
export const CARD = 'rounded-card border border-border-200 bg-white'
// A card that opens a page lifts a little on hover and on keyboard focus. The image inside zooms
// slowly. `group` on the card drives the image. Reduced motion shortens both to nothing.
export const CARD_LINK = `${CARD} group transition-[box-shadow,border-color] duration-200 hover:border-border-300 hover:shadow-lift focus-within:border-border-300 focus-within:shadow-lift`
export const CARD_IMAGE =
  'overflow-hidden [&_img]:size-full [&_img]:object-cover [&_img]:transition-transform [&_img]:duration-500 group-hover:[&_img]:scale-[1.03]'
export const CARD_TITLE = 'text-2xl leading-[1.9375rem] font-semibold'

// Link of the section header and of a card: Label/Button 18/24 semibold.
const SECTION_LINK = `${TOUCH_TARGET} text-lg leading-6 font-semibold text-primary-600 hover:underline`

// Heading and "view all" link. The link sits on the right from 1024 px and under the heading below.
export function SectionHeader({
  heading,
  linkLabel,
  href,
}: {
  heading?: string | null
  linkLabel: string
  href: string
}) {
  return (
    <div className="flex flex-col gap-5 desktop:flex-row desktop:items-center desktop:justify-between">
      {heading && <h2 className={SECTION_HEADING}>{heading}</h2>}
      <Link href={href} className={`${SECTION_LINK} self-start`}>
        {linkLabel}
        <span aria-hidden="true" className="ml-2">
          &rarr;
        </span>
      </Link>
    </div>
  )
}

// Items sit one level under the section heading. Without a heading they are h2, so the page never
// jumps from h1 to h3 (PUB-F10-S05-AC02).
export function ItemTitle({
  underHeading,
  className = CARD_TITLE,
  children,
}: {
  underHeading: boolean
  className?: string
  children: ReactNode
}) {
  const Tag = underHeading ? 'h3' : 'h2'
  return <Tag className={className}>{children}</Tag>
}

// Icon tile of a service card: the service image when it has one.
export function ServiceIcon({ image }: { image: NonNullable<ReturnType<typeof usableMedia>> }) {
  return (
    <div className="size-12 overflow-hidden rounded-control bg-primary-50 [&_img]:size-full [&_img]:object-cover">
      <MediaImage media={image} sizes="48px" decorative />
    </div>
  )
}

// Featured services of the Figma Home (PUB-F01-S03). A section without services is not drawn, so
// it leaves no heading and no blank band (E1, AC03, AC05). Services have no draft state (CMS-F05 Q1).
export async function HomeServices({ block }: { block: BlockOf<'servicesList'> }) {
  const services = await (block.mode === 'featured' ? findFeaturedServices() : findAllServices())
  if (services.length === 0) return null
  return (
    <section data-block-type="servicesList" className={`reveal ${SECTION_BAND}`}>
      <div className={`${BAND_INNER} flex flex-col gap-8`}>
        <SectionHeader heading={block.heading} linkLabel="All services" href="/services" />
        <ul className={CARD_LIST}>
          {services.map((service) => (
            <li
              key={service.id}
              data-testid="services-list-item"
              className={`${CARD_LINK} flex flex-col gap-6 p-8`}
            >
              {service.image && <ServiceIcon image={service.image} />}
              <ItemTitle underHeading={!!block.heading}>{service.title}</ItemTitle>
              <p className="text-base leading-[1.625rem] text-text-600">{service.summary}</p>
              {/* Every card opens the Services page (PUB-F01 Nav-1, S06-AC02). */}
              <Link href="/services" className={SECTION_LINK}>
                Explore service
                <span className="sr-only">: {service.title}</span>
                <span aria-hidden="true" className="ml-2">
                  &rarr;
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

type PostCardData = Awaited<ReturnType<typeof findPublishedPosts>>[number]

// Article card of the Figma Home and Blog frames: image, then title, excerpt and date with 24 px
// padding and 12 px gap. The whole card opens the post. A post without a usable image shows
// without the image area (PUB-F04-S05). The image height differs by page: Home fixes it at 202.5 px,
// Blog keeps 16:9 (`aspect-video`) on mobile and tablet and 202.5 px from 1024 px.
export function PostCard({
  post,
  testId,
  underHeading,
  imageClassName = 'aspect-video desktop:aspect-auto desktop:h-[202.5px]',
}: {
  post: PostCardData
  testId: string
  underHeading: boolean
  imageClassName?: string
}) {
  const image = usableMedia(post.featuredImage)
  return (
    <li data-testid={testId} className={`${CARD_LINK} relative flex flex-col overflow-hidden`}>
      {image && (
        <div className={`${imageClassName} ${CARD_IMAGE}`}>
          <MediaImage media={image} sizes="(min-width: 1024px) 384px, 100vw" decorative />
        </div>
      )}
      <div className="flex flex-col gap-3 p-6">
        <ItemTitle underHeading={underHeading}>
          <Link
            href={`/blog/${post.slug}`}
            className="after:absolute after:inset-0 hover:text-primary-700"
          >
            {post.title}
          </Link>
        </ItemTitle>
        <p className="text-base leading-[1.625rem] text-text-600">{post.excerpt}</p>
        {post.publishedAt && (
          <time dateTime={post.publishedAt} className="text-sm leading-[1.3125rem] text-text-600">
            {formatPublishedDate(post.publishedAt)}
          </time>
        )}
      </div>
    </li>
  )
}

// Latest insights of the Figma Home (PUB-F01-S04): the latest 3 published posts. A section without
// posts is not drawn and shows no error (E2). A post unpublished later is gone on the next render (E5).
export async function HomeLatestPosts({ block }: { block: BlockOf<'featuredPosts'> }) {
  const posts = await findPublishedPosts(FEATURED_POSTS_COUNT)
  if (posts.length === 0) return null
  return (
    <section data-block-type="featuredPosts" className={`reveal bg-surface-50 ${SECTION_BAND}`}>
      <div className={`${BAND_INNER} flex flex-col gap-8`}>
        <SectionHeader heading={block.heading} linkLabel="All articles" href="/blog" />
        <ul className={CARD_LIST}>
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              testId="featured-post-item"
              underHeading={!!block.heading}
              imageClassName="h-[202.5px]"
            />
          ))}
        </ul>
      </div>
    </section>
  )
}
