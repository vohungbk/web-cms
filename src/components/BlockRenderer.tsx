import { RichText } from '@payloadcms/richtext-lexical/react'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { MediaImage } from '@/components/MediaImage'
import { PAGE_BLOCK_SLUGS } from '@/blocks/page-blocks'
import { isEmptyRichText, keepCompleteEntries, missingField } from '@/lib/blocks'
import { formatPublishedDate } from '@/lib/format-date'
import { LINK } from '@/lib/link-styles'
import { headingConverters } from '@/lib/rich-text-headings'
import { findPublishedPosts } from '@/lib/published-posts'
import { findAllServices, findFeaturedServices } from '@/lib/services'
import { getSiteSettings } from '@/lib/site-settings'
import { isSafeUrl, safeLinkConverters } from '@/lib/safe-link-converter'
import { usableMedia } from '@/lib/usable-media'
import type { Page } from '@/payload-types'

const HEADING = 'text-[1.75rem] leading-tight font-bold'

type Block = NonNullable<Page['layout']>[number]
type BlockOf<T extends Block['blockType']> = Extract<Block, { blockType: T }>

// A button without a label, or with a link that is not safe, is left out.
// Primary button of the Figma design: 44 px high, Label/Button 16/24.
const BUTTON =
  'inline-flex min-h-11 items-center self-start rounded-control bg-primary-600 px-6 text-base leading-6 font-semibold text-white hover:bg-primary-700'

function ButtonLink({
  label,
  link,
  className = LINK,
}: {
  label?: string | null
  link?: string | null
  className?: string
}) {
  if (!label || !link || !isSafeUrl(link)) return null
  return (
    <a href={link} className={className}>
      {label}
    </a>
  )
}

// Follows the Figma Hero (PUB-F08-S01): text on the left and image on the right from 1024 px,
// stacked below that. The heading stays an h2 because the page title is the only h1. An image that
// was deleted or has no file is left out (CMS-F03 E1), and the text then uses the full width.
function Hero({ block }: { block: BlockOf<'hero'> }) {
  const image = usableMedia(block.image)
  const { buttonLabel, buttonLink } = block
  return (
    <div className={`grid items-center gap-8 tablet:gap-12 ${image ? 'desktop:grid-cols-2' : ''}`}>
      <div className="flex flex-col gap-6">
        <h2 className="text-[2rem] leading-[2.3125rem] font-bold desktop:text-[2.75rem] desktop:leading-[3.1875rem]">
          {block.heading}
        </h2>
        {block.subheading && (
          <p className="text-[1.0625rem] leading-[1.6875rem] text-text-600 desktop:text-lg desktop:leading-[1.8125rem]">
            {block.subheading}
          </p>
        )}
        <ButtonLink label={buttonLabel} link={buttonLink} className={BUTTON} />
      </div>
      {image && (
        <div className="overflow-hidden rounded-card">
          <MediaImage media={image} />
        </div>
      )}
    </div>
  )
}

function ImageWithText({ block }: { block: BlockOf<'imageWithText'> }) {
  const image = usableMedia(block.image)
  return (
    <div
      data-image-position={block.imagePosition}
      className={`flex flex-col gap-6 tablet:items-center ${
        block.imagePosition === 'right' ? 'tablet:flex-row-reverse' : 'tablet:flex-row'
      }`}
    >
      {image && (
        <div className="tablet:w-1/2">
          <MediaImage media={image} />
        </div>
      )}
      <div className="tablet:flex-1">
        {block.heading && <h2 className={HEADING}>{block.heading}</h2>}
        <p>{block.text}</p>
      </div>
    </div>
  )
}

// The Featured posts block always shows the latest 3 published posts (CMS-F03 Q1, F5).
export const FEATURED_POSTS_COUNT = 3

// Titles of the items in a list sit one level under the block heading. Without a block heading
// they are h2, so the page never jumps from h1 to h3 (PUB-F10-S05-AC02).
function ItemTitle({
  underHeading,
  className,
  children,
}: {
  underHeading: boolean
  className: string
  children: ReactNode
}) {
  const Tag = underHeading ? 'h3' : 'h2'
  return <Tag className={className}>{children}</Tag>
}

// Blocks that read data (services, posts, testimonials, contact details) draw their own section, so
// that a block with nothing to show leaves no heading and no blank area (PUB-F08 E3, E4).
function BlockSection({ type, children }: { type: Block['blockType']; children: ReactNode }) {
  return (
    <section data-block-type={type} className="py-8">
      {children}
    </section>
  )
}

// Follows the Figma Featured services and Services catalogue sections: cards in three columns from
// 1024 px, two from 640 px. The icon tile shows the service image when it has one.
export async function ServicesList({ block }: { block: BlockOf<'servicesList'> }) {
  const services = await (block.mode === 'featured' ? findFeaturedServices() : findAllServices())
  if (services.length === 0) return null
  return (
    <BlockSection type="servicesList">
      {block.heading && (
        <h2 className="text-[1.625rem] leading-[1.9375rem] font-bold desktop:text-[2rem] desktop:leading-[2.375rem]">
          {block.heading}
        </h2>
      )}
      <ul className="mt-8 grid gap-6 tablet:grid-cols-2 desktop:grid-cols-3">
        {services.map((service) => (
          <li
            key={service.id}
            data-testid="services-list-item"
            className="flex flex-col gap-4 rounded-card border border-border-200 bg-white p-8"
          >
            {service.image && (
              <div className="size-12 overflow-hidden rounded-control bg-primary-50 [&_img]:size-full [&_img]:object-cover">
                <MediaImage media={service.image} sizes="48px" decorative />
              </div>
            )}
            <ItemTitle
              underHeading={!!block.heading}
              className="text-2xl leading-[1.9375rem] font-semibold"
            >
              {service.title}
            </ItemTitle>
            <p className="text-base leading-[1.625rem] text-text-600">{service.summary}</p>
          </li>
        ))}
      </ul>
    </BlockSection>
  )
}

export async function FeaturedPosts({ block }: { block: BlockOf<'featuredPosts'> }) {
  const posts = await findPublishedPosts(FEATURED_POSTS_COUNT)
  if (posts.length === 0) return null
  return (
    <BlockSection type="featuredPosts">
      {block.heading && <h2 className={HEADING}>{block.heading}</h2>}
      <ul className="mt-4 flex flex-col gap-6">
        {posts.map((post) => (
          <li key={post.id} data-testid="featured-post-item">
            <ItemTitle underHeading={!!block.heading} className="text-xl font-semibold">
              <Link href={`/blog/${post.slug}`} className="hover:text-primary-700">
                {post.title}
              </Link>
            </ItemTitle>
            {post.publishedAt && (
              <time dateTime={post.publishedAt} className="text-text-600">
                {formatPublishedDate(post.publishedAt)}
              </time>
            )}
            <p>{post.excerpt}</p>
          </li>
        ))}
      </ul>
    </BlockSection>
  )
}

function Cta({ block }: { block: BlockOf<'cta'> }) {
  const { buttonLabel, buttonLink } = block
  return (
    <>
      <h2 className={HEADING}>{block.heading}</h2>
      {block.text && <p className="text-text-600">{block.text}</p>}
      <ButtonLink label={buttonLabel} link={buttonLink} />
    </>
  )
}

// A block with no entries is hidden (PUB-F08-S07-AC03).
function Testimonials({ block }: { block: BlockOf<'testimonials'> }) {
  const entries = keepCompleteEntries(block.entries)
  if (entries.length === 0) return null
  return (
    <BlockSection type="testimonials">
      <ul className="flex flex-col gap-6">
        {entries.map((entry) => (
          <li key={entry.id}>
            <blockquote>{entry.quote}</blockquote>
            <p className="font-semibold">{entry.name}</p>
            {entry.roleOrCompany && <p className="text-text-600">{entry.roleOrCompany}</p>}
          </li>
        ))}
      </ul>
    </BlockSection>
  )
}

// No values of its own: the email and phone come from Site Settings (CMS-F03-S09). The whole block
// is hidden while both are empty.
export async function ContactDetails() {
  const { contactEmail, contactPhone } = await getSiteSettings()
  if (!contactEmail && !contactPhone) return null
  return (
    <BlockSection type="contactDetails">
      <ul className="flex flex-col gap-2">
        {contactEmail && (
          <li>
            <a href={`mailto:${contactEmail}`} className={LINK}>
              {contactEmail}
            </a>
          </li>
        )}
        {contactPhone && (
          <li>
            <a href={`tel:${contactPhone.replace(/\s/g, '')}`} className={LINK}>
              {contactPhone}
            </a>
          </li>
        )}
      </ul>
    </BlockSection>
  )
}

function BlockContent({ block }: { block: Block }) {
  switch (block.blockType) {
    case 'hero':
      return <Hero block={block} />
    case 'richText':
      return (
        <RichText
          data={block.content}
          converters={({ defaultConverters }) => ({
            ...defaultConverters,
            ...safeLinkConverters,
            ...headingConverters,
          })}
        />
      )
    case 'imageWithText':
      return <ImageWithText block={block} />
    case 'servicesList':
      return <ServicesList block={block} />
    case 'featuredPosts':
      return <FeaturedPosts block={block} />
    case 'cta':
      return <Cta block={block} />
    case 'testimonials':
      return <Testimonials block={block} />
    case 'contactDetails':
      return <ContactDetails />
    default:
      return null
  }
}

// These blocks draw their own section, because they may have nothing to show.
const OWN_SECTION: Array<Block['blockType']> = [
  'servicesList',
  'featuredPosts',
  'testimonials',
  'contactDetails',
]

// Shows the blocks in the stored order (CMS-F03 R7). A block of a type that no longer exists, or
// one that lacks data it cannot be shown without, is skipped and logged on the server, so one bad
// block never breaks the page (PUB-F08 R11). The log has the block id and slug, never its content.
export function BlockRenderer({ blocks, pageSlug }: { blocks: Page['layout']; pageSlug?: string }) {
  const shown = (blocks ?? []).filter((block) => {
    const reason = skipReason(block)
    if (reason) {
      console.warn(
        `[block-renderer] skipped block type=${block.blockType} id=${block.id} page=${pageSlug ?? ''}: ${reason}`,
      )
    }
    return !reason
  })

  return (
    <>
      {shown
        // An empty Rich text block leaves no blank area (PUB-F08-S02-AC03).
        .filter((block) => block.blockType !== 'richText' || !isEmptyRichText(block.content))
        .map((block) =>
          OWN_SECTION.includes(block.blockType) ? (
            <BlockContent key={block.id} block={block} />
          ) : (
            <BlockSection key={block.id} type={block.blockType}>
              <BlockContent block={block} />
            </BlockSection>
          ),
        )}
    </>
  )
}

function skipReason(block: Block) {
  if (!PAGE_BLOCK_SLUGS.includes(block.blockType)) return 'unknown type'
  const field = missingField(block)
  return field && `missing ${field}`
}
