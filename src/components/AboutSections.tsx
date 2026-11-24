import type { ReactNode } from 'react'

import {
  BAND_INNER,
  BAND_PADDING,
  RICH_TEXT_BAND_INNER,
  SECTION_HEADING,
} from '@/components/HomeSections'
import { MediaImage } from '@/components/MediaImage'
import { usableMedia } from '@/lib/usable-media'
import type { Page } from '@/payload-types'

type Block = NonNullable<Page['layout']>[number]
export type ImageWithTextBlock = Extract<Block, { blockType: 'imageWithText' }>

// Page heading and lead text of the Figma About, Services and Service detail frames.
export const PAGE_H1 =
  'text-[2.25rem] leading-10 font-bold tracking-[-0.01em] tablet:text-[2.75rem] tablet:leading-[3.1875rem] tablet:tracking-[-0.005em]'
export const PAGE_LEAD =
  'text-[1.0625rem] leading-[1.6875rem] text-text-600 tablet:text-lg tablet:leading-[1.8125rem]'

// Page introduction of the Figma About and Services frames (PUB-F02-S01, PUB-F03-S01): 48 / 16 on mobile, 64 / 24 from 640 px
// and 40 sideways from 1024 px, gap 32 (20 on desktop). The heading is the page h1. It is the
// Hero block of the page, or the page title when the page has no Hero.
export function PageIntro({
  heading,
  subheading,
  eyebrow,
  bottom = 'pb-6 desktop:pb-14',
}: {
  heading: string
  subheading?: string | null
  // Small label above the heading, as on the Figma Blog frame: Label/Medium 14/20, primary-600.
  eyebrow?: string
  // Bottom padding: About sits on its story (24 / 56 px), Services above its catalogue (48 / 64 / 56 px).
  bottom?: string
}) {
  return (
    <section
      data-block-type="hero"
      className={`px-4 pt-12 tablet:px-6 tablet:pt-16 desktop:px-10 ${bottom}`}
    >
      <div className={`${BAND_INNER} flex flex-col gap-8 desktop:gap-5`}>
        {eyebrow && <p className="text-sm leading-5 font-medium text-primary-600">{eyebrow}</p>}
        <h1 className={PAGE_H1}>{heading}</h1>
        {subheading && <p className={PAGE_LEAD}>{subheading}</p>}
      </div>
    </section>
  )
}

// Our story of the Figma About frame: image and text side by side from 1024 px with a 64 px gap,
// stacked below that. No top padding, because the introduction above has its own bottom padding.
// An image that was deleted or broken is left out, or shows its alt text, and the text stays.
export function AboutStory({ block }: { block: ImageWithTextBlock }) {
  const image = usableMedia(block.image)
  return (
    <section
      data-block-type="imageWithText"
      data-image-position={block.imagePosition}
      className="px-4 pb-12 tablet:px-6 tablet:pb-16 desktop:px-10 desktop:pb-20"
    >
      <div
        className={`${BAND_INNER} grid items-center gap-8 ${image ? 'desktop:grid-cols-2 desktop:gap-16' : ''}`}
      >
        {image && (
          <div
            className={`overflow-hidden rounded-card ${block.imagePosition === 'right' ? 'desktop:order-2' : ''}`}
          >
            <MediaImage media={image} sizes="(min-width: 1024px) 568px, 100vw" />
          </div>
        )}
        <div className="flex flex-col gap-4">
          {block.heading && <h2 className={SECTION_HEADING}>{block.heading}</h2>}
          <p className="text-base leading-[1.625rem] text-text-600 tablet:text-lg tablet:leading-[1.8125rem]">
            {block.text}
          </p>
        </div>
      </div>
    </section>
  )
}

// A Rich text block of the About page: the mission is a white section, the next ones sit on the
// light band (Our approach, surface-50). Band padding is 48 px high on desktop.
export function PageBand({ band, children }: { band: boolean; children: ReactNode }) {
  return (
    <section
      data-block-type="richText"
      className={`${band ? 'bg-surface-50 desktop:py-12' : ''} ${BAND_PADDING}`}
    >
      <div className={RICH_TEXT_BAND_INNER}>{children}</div>
    </section>
  )
}

// Team or profile (PUB-F02-S02): the Image with text blocks that follow the story, in a grid of
// cards. One column, two from 640 px, three from 1024 px. There is no team collection (PUB-F02 Q1).
// With no such block, the section is not drawn (E2).
export function AboutTeam({ blocks }: { blocks: ImageWithTextBlock[] }) {
  if (blocks.length === 0) return null
  return (
    <section data-block-type="team" className={`${BAND_PADDING} desktop:py-20`}>
      <ul className={`${BAND_INNER} grid gap-6 tablet:grid-cols-2 desktop:grid-cols-3`}>
        {blocks.map((block) => {
          const image = usableMedia(block.image)
          return (
            <li key={block.id} data-testid="about-team-item" className="flex flex-col gap-4">
              {image && (
                <div className="aspect-[4/3] overflow-hidden rounded-card [&_img]:size-full [&_img]:object-cover">
                  <MediaImage media={image} sizes="(min-width: 1024px) 384px, 100vw" />
                </div>
              )}
              {block.heading && <h2 className="text-xl font-semibold">{block.heading}</h2>}
              <p className="text-base leading-[1.625rem] text-text-600">{block.text}</p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// Contact invitation of the Figma About and Services frames (PUB-F02-S03, PUB-F03-S02): the Call to action block as a light
// band. Text and button sit side by side from 1024 px (gap 48, button centred), and stack below
// that (gap 32). Padding is 48 / 16 on mobile, 64 / 24 from 640 px, and 56 / 40 on desktop. The
// button is passed in, so a missing label or an unsafe link leaves the band with text only.
export function CtaBand({
  heading,
  text,
  children,
}: {
  heading: string
  text?: string | null
  children: ReactNode
}) {
  return (
    <section
      data-block-type="cta"
      className="bg-primary-50 px-4 py-12 tablet:px-6 tablet:py-16 desktop:px-10 desktop:py-14"
    >
      <div
        className={`${BAND_INNER} flex flex-col gap-8 desktop:flex-row desktop:items-center desktop:gap-12`}
      >
        <div className="flex flex-col gap-3 desktop:flex-1">
          <h2 className={SECTION_HEADING}>{heading}</h2>
          {text && <p className="text-base leading-[1.625rem] text-text-600">{text}</p>}
        </div>
        {children}
      </div>
    </section>
  )
}
