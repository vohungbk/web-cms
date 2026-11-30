import { RichText } from '@payloadcms/richtext-lexical/react'
import Link from 'next/link'
import { Fragment, type ReactNode } from 'react'

import {
  PageBand,
  CtaBand,
  PageIntro,
  AboutStory,
  AboutTeam,
  type ImageWithTextBlock,
} from '@/components/AboutSections'
import {
  BAND_INNER,
  BAND_PADDING,
  CARD,
  FEATURED_POSTS_COUNT,
  HomeLatestPosts,
  HomeServices,
  ItemTitle,
  RICH_TEXT_BAND_INNER,
  ServiceIcon,
} from '@/components/HomeSections'
import { LandingServices, LandingSupport } from '@/components/LandingSections'
import { MediaImage } from '@/components/MediaImage'
import { PAGE_BLOCK_SLUGS } from '@/blocks/page-blocks'
import { isEmptyRichText, keepCompleteEntries, missingField } from '@/lib/blocks'
import { formatPublishedDate } from '@/lib/format-date'
import { LINK } from '@/lib/link-styles'
import { headingConverters } from '@/lib/rich-text-headings'
import { Experience, Skills } from '@/components/ProfileSections'
import { keepCompleteGroups, sortExperience } from '@/lib/profile-blocks'
import { findPublishedPosts } from '@/lib/published-posts'
import type { SectionKey, Sections } from '@/lib/sections'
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
export const BUTTON =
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

// Hero of the Figma Home frame. The Home page has no title above it, so the heading is the h1.
// Two equal columns from 1024 px (588 px each, gap 24, text column padded 40 on the right),
// stacked below that. The image is 16:9 when stacked and 588 x 464 beside the text. Primary
// button is 48 px high.
// The Landing page (PUB-F07) uses the same hero on a light band, with a 588 x 440 image.
function HomeHero({ block, landing = false }: { block: BlockOf<'hero'>; landing?: boolean }) {
  const image = usableMedia(block.image)
  return (
    <section
      data-block-type="hero"
      className={landing ? `bg-primary-50 ${BAND_PADDING}` : BAND_PADDING}
    >
      <div
        className={`${BAND_INNER} grid items-center gap-8 ${image ? 'desktop:grid-cols-2 desktop:gap-6' : ''}`}
      >
        <div className={`flex flex-col gap-6 ${image ? 'desktop:pr-10' : ''}`}>
          <h1 className="text-[2.25rem] leading-10 font-bold text-balance tracking-[-0.01em] tablet:text-[2.75rem] tablet:leading-[3.1875rem] tablet:tracking-[-0.005em] desktop:text-[3.5rem] desktop:leading-[3.875rem] desktop:tracking-[-0.01em]">
            {block.heading}
          </h1>
          {block.subheading && (
            <p className="text-[1.0625rem] leading-[1.6875rem] text-text-600 tablet:text-lg tablet:leading-[1.8125rem]">
              {block.subheading}
            </p>
          )}
          <ButtonLink
            label={block.buttonLabel}
            link={block.buttonLink}
            className={`${BUTTON} min-h-12`}
          />
        </div>
        {image && (
          <div
            className={`aspect-video overflow-hidden rounded-card shadow-lift [&_img]:size-full [&_img]:object-cover ${
              landing ? 'desktop:aspect-[588/440]' : 'desktop:aspect-[588/464]'
            }`}
          >
            {/* The hero is the first screen of the page, so its image loads first. */}
            <MediaImage media={image} sizes="(min-width: 1024px) 588px, 100vw" priority />
          </div>
        )}
      </div>
    </section>
  )
}

// The introduction of the Figma Home frame: a Rich text block on the light band right under the
// hero. Headings inside it follow the Figma H2 (26/31, 32/38 from 640 px). An empty block was
// already filtered out, so no empty band is drawn (PUB-F01-S02-AC03).
function HomeIntroduction({ block }: { block: BlockOf<'richText'> }) {
  return (
    <section data-block-type="richText" className={`bg-surface-50 ${BAND_PADDING} desktop:py-12`}>
      <div className={RICH_TEXT_BAND_INNER}>
        <RichTextContent block={block} />
      </div>
    </section>
  )
}

function RichTextContent({ block }: { block: BlockOf<'richText'> }) {
  return (
    <RichText
      className="flex flex-col gap-5"
      data={block.content}
      converters={({ defaultConverters }) => ({
        ...defaultConverters,
        ...safeLinkConverters,
        ...headingConverters,
      })}
    />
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

// The Featured posts block always shows the latest 3 published posts (CMS-F03 Q1, F5). Defined with the Home sections and kept exported from here for the specs.
export { FEATURED_POSTS_COUNT }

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
            {service.image && <ServiceIcon image={service.image} />}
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

// A block with no entries is hidden (PUB-F08-S07-AC03). A testimonial has a quote and a name, and
// optionally a role or company and a photo (PRT-F05-S01). Without a photo the card keeps its layout.
function Testimonials({ block }: { block: BlockOf<'testimonials'> }) {
  const entries = keepCompleteEntries(block.entries)
  if (entries.length === 0) return null
  return (
    <section data-block-type="testimonials" aria-label="Testimonials" className="reveal py-8">
      <ul className="grid gap-6 tablet:grid-cols-2 desktop:grid-cols-3">
        {entries.map((entry) => {
          const photo = usableMedia(entry.photo)
          return (
            <li
              key={entry.id}
              className={`${CARD} flex flex-col gap-5 bg-surface-50 p-6 desktop:p-8`}
            >
              <span
                aria-hidden="true"
                className="text-5xl leading-none font-bold text-primary-600/30 select-none"
              >
                &ldquo;
              </span>
              <blockquote className="-mt-4 text-base leading-[1.625rem] text-text-900 [overflow-wrap:anywhere] desktop:text-lg desktop:leading-[1.8125rem]">
                {entry.quote}
              </blockquote>
              <div className="mt-auto flex items-center gap-3 border-t border-border-200 pt-5">
                {photo && (
                  <span className="block size-12 shrink-0 overflow-hidden rounded-full [&_img]:size-full [&_img]:object-cover">
                    <MediaImage media={{ ...photo, caption: null }} sizes="48px" decorative />
                  </span>
                )}
                <div className="flex flex-col [overflow-wrap:anywhere]">
                  <p className="text-base leading-6 font-semibold">{entry.name}</p>
                  {entry.roleOrCompany && (
                    <p className="text-sm leading-[1.3125rem] text-text-600">
                      {entry.roleOrCompany}
                    </p>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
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
      return <RichTextContent block={block} />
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
    case 'skills':
      return <Skills block={block} />
    case 'experience':
      return <Experience block={block} />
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
  'skills',
  'experience',
]

// Blocks of the Home page that are not bands sit in the same container as the other pages.
const HOME_CONTAINER = 'mx-auto max-w-site px-4 tablet:px-6 desktop:px-8'

// Shows the blocks in the stored order (CMS-F03 R7). A block of a type that no longer exists, or
// one that lacks data it cannot be shown without, is skipped and logged on the server, so one bad
// block never breaks the page (PUB-F08 R11). The log has the block id and slug, never its content.
// On the Home page (`home`), the first Hero is the Figma Home hero with the page h1, and the first
// Rich text block is the introduction band (PUB-F01 R1, R2). The page has no title above them.
// On the About page (`about`, PUB-F02), the first Hero is the page introduction with the h1 (the
// page title when there is no Hero), the first Image with text is Our story, the next ones are
// the team cards, Rich text blocks are the mission and the light bands, and the Call to action
// block is the Contact invitation band.
// On the Services page (`services`, PUB-F03), the first Hero is the page introduction (the page
// title when there is no Hero), the services catalogue follows it, and the other blocks come after.
// Services list blocks are left out, because the catalogue is that list.
// On the Landing page (`landing`, PUB-F07), the first Hero is the campaign hero with the h1 (the page
// title when there is no Hero), Image with text blocks are the support sections, and the Services
// list is drawn as rows.
// Blocks that show the content of a section, left out when that section is off (PRT-F06-S04-AC01).
const BLOCK_SECTION: Partial<Record<Block['blockType'], SectionKey>> = {
  servicesList: 'services',
  featuredPosts: 'blog',
  testimonials: 'testimonials',
  skills: 'profile',
  experience: 'profile',
}

export function BlockRenderer({
  blocks,
  pageSlug,
  home = false,
  about,
  services,
  landing,
  sections,
}: {
  blocks: Page['layout']
  pageSlug?: string
  home?: boolean
  about?: { title: string }
  services?: { title: string; catalogue: ReactNode }
  landing?: { title: string }
  sections?: Sections
}) {
  const shown = (blocks ?? [])
    // A block of a section that is off is hidden without an error (PRT-F06-S04-AC04).
    .filter((block) => {
      const section = BLOCK_SECTION[block.blockType]
      return !section || sections?.[section] !== false
    })
    .filter((block) => {
      const reason = skipReason(block)
      if (reason) {
        console.warn(
          `[block-renderer] skipped block type=${block.blockType} id=${block.id} page=${pageSlug ?? ''}: ${reason}`,
        )
      }
      return !reason
    })
    // An empty Rich text block leaves no blank area (PUB-F08-S02-AC03). The same goes for a Skills or
    // Experience block with nothing to show (PRT-F02-S03-AC04).
    .filter((block) => block.blockType !== 'richText' || !isEmptyRichText(block.content))
    .filter((block) => block.blockType !== 'skills' || keepCompleteGroups(block.groups).length > 0)
    .filter((block) => block.blockType !== 'experience' || sortExperience(block.entries).length > 0)
  const firstHero = home ? shown.find((block) => block.blockType === 'hero') : undefined
  const firstText = home ? shown.find((block) => block.blockType === 'richText') : undefined
  const aboutHero = about ? shown.find((block) => block.blockType === 'hero') : undefined
  const aboutMission = about ? shown.find((block) => block.blockType === 'richText') : undefined
  const aboutImages = about ? shown.filter((block) => block.blockType === 'imageWithText') : []
  const [aboutStory, ...aboutTeam] = aboutImages
  const servicesHero = services ? shown.find((block) => block.blockType === 'hero') : undefined
  const landingHero = landing ? shown.find((block) => block.blockType === 'hero') : undefined
  // Pages with their own layout of bands (About, Services, Landing).
  const custom = !!about || !!services || !!landing
  const wide = home || custom

  return (
    <>
      {about && !aboutHero && <PageIntro heading={about.title} />}
      {landing && !landingHero && <PageIntro heading={landing.title} />}
      {services && (
        <>
          <PageIntro
            heading={servicesHero?.heading ?? services.title}
            subheading={servicesHero?.subheading}
            bottom="pb-12 tablet:pb-16 desktop:pb-14"
          />
          {services.catalogue}
        </>
      )}
      {shown.map((block) => {
        if (block.blockType === 'hero' && block === firstHero) {
          return <HomeHero key={block.id} block={block} />
        }
        if (block.blockType === 'richText' && block === firstText) {
          return <HomeIntroduction key={block.id} block={block} />
        }
        if (block === landingHero) {
          return <HomeHero key={block.id} block={block} landing />
        }
        // On Home, an Image with text block is a full-width band like the Landing support section.
        if ((landing || home) && block.blockType === 'imageWithText') {
          return <LandingSupport key={block.id} block={block} />
        }
        if (landing && block.blockType === 'servicesList') {
          return <LandingServices key={block.id} block={block} />
        }
        if (about && block.blockType === 'hero' && block === aboutHero) {
          return <PageIntro key={block.id} heading={block.heading} subheading={block.subheading} />
        }
        if (services && (block === servicesHero || block.blockType === 'servicesList')) return null
        if (custom && block.blockType === 'richText') {
          return (
            <PageBand key={block.id} band={!!services || block !== aboutMission}>
              <RichTextContent block={block} />
            </PageBand>
          )
        }
        // On a page with its own bands, Skills and Experience line up with the other bands.
        if (custom && (block.blockType === 'skills' || block.blockType === 'experience')) {
          return (
            <div key={block.id} className="px-4 tablet:px-6 desktop:px-10">
              <div className={BAND_INNER}>
                <BlockContent block={block} />
              </div>
            </div>
          )
        }
        if ((custom || home) && block.blockType === 'cta') {
          return (
            <CtaBand key={block.id} heading={block.heading} text={block.text}>
              <ButtonLink
                label={block.buttonLabel}
                link={block.buttonLink}
                className={`${BUTTON} min-h-12 shrink-0 desktop:self-center`}
              />
            </CtaBand>
          )
        }
        if (about && block.blockType === 'imageWithText') {
          if (block === aboutStory) return <AboutStory key={block.id} block={block} />
          // All the team cards are drawn together, at the place of the first one.
          return block === aboutTeam[0] ? (
            <AboutTeam key={block.id} blocks={aboutTeam as ImageWithTextBlock[]} />
          ) : null
        }
        // Featured services and Latest insights are full-width bands on Home (PUB-F01 R3, R4).
        if (home && block.blockType === 'servicesList') {
          return <HomeServices key={block.id} block={block} />
        }
        if (home && block.blockType === 'featuredPosts') {
          return <HomeLatestPosts key={block.id} block={block} />
        }
        const content = OWN_SECTION.includes(block.blockType) ? (
          <BlockContent block={block} />
        ) : (
          <BlockSection type={block.blockType}>
            <BlockContent block={block} />
          </BlockSection>
        )
        return wide ? (
          <div key={block.id} className={HOME_CONTAINER}>
            {content}
          </div>
        ) : (
          <Fragment key={block.id}>{content}</Fragment>
        )
      })}
    </>
  )
}

function skipReason(block: Block) {
  if (!PAGE_BLOCK_SLUGS.includes(block.blockType)) return 'unknown type'
  const field = missingField(block)
  return field && `missing ${field}`
}
