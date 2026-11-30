import Link from 'next/link'

import type { ImageWithTextBlock } from '@/components/AboutSections'
import {
  BAND_INNER,
  BAND_PADDING,
  ItemTitle,
  SECTION_BAND,
  SECTION_HEADING,
  ServiceIcon,
} from '@/components/HomeSections'
import { MediaImage } from '@/components/MediaImage'
import { TEXT_LINK } from '@/lib/link-styles'
import { findAllServices, findFeaturedServices } from '@/lib/services'
import { usableMedia } from '@/lib/usable-media'
import type { Page } from '@/payload-types'

type Block = NonNullable<Page['layout']>[number]
type ServicesListBlock = Extract<Block, { blockType: 'servicesList' }>

// Personal support of the Figma Landing page (PUB-F07-S01): an Image with text block on a white
// band. Image and text sit side by side from 1024 px (gap 64, image 588 x 408), stacked below that.
// Padding is 80 / 40 on desktop, 64 / 24 from 640 px and 48 / 16 on mobile. A deleted image is left
// out and the text stays (CMS-F03 E1).
export function LandingSupport({ block }: { block: ImageWithTextBlock }) {
  const image = usableMedia(block.image)
  return (
    <section
      data-block-type="imageWithText"
      data-image-position={block.imagePosition}
      className={`reveal ${SECTION_BAND}`}
    >
      <div
        className={`${BAND_INNER} grid items-center gap-8 ${image ? 'desktop:grid-cols-2 desktop:gap-16' : ''}`}
      >
        {image && (
          <div
            className={`aspect-video overflow-hidden rounded-card desktop:aspect-[588/408] [&_img]:size-full [&_img]:object-cover ${
              block.imagePosition === 'right' ? 'desktop:order-2' : ''
            }`}
          >
            <MediaImage media={image} sizes="(min-width: 1024px) 588px, 100vw" />
          </div>
        )}
        <div className="flex flex-col gap-6">
          {block.heading && <h2 className={SECTION_HEADING}>{block.heading}</h2>}
          <p className="text-base leading-[1.625rem] text-text-600 tablet:text-lg tablet:leading-[1.8125rem]">
            {block.text}
          </p>
        </div>
      </div>
    </section>
  )
}

// Services list of the Figma Landing page: one row per service on the light band, each with a line
// above it. From 1024 px a row reads icon, title, summary and link side by side (gap 24, 28 px
// above and below); below that it stacks. The section is not drawn without services, so there is
// no heading and no blank band.
export async function LandingServices({ block }: { block: ServicesListBlock }) {
  const services = await (block.mode === 'featured' ? findFeaturedServices() : findAllServices())
  if (services.length === 0) return null
  return (
    <section
      data-block-type="servicesList"
      className={`bg-surface-50 ${BAND_PADDING} desktop:pt-14 desktop:pb-16`}
    >
      <div className={`${BAND_INNER} flex flex-col gap-8`}>
        {block.heading && <h2 className={SECTION_HEADING}>{block.heading}</h2>}
        <ul>
          {services.map((service) => (
            <li
              key={service.id}
              data-testid="services-list-item"
              className="flex flex-col gap-3 border-t border-border-200 py-7 desktop:flex-row desktop:items-center desktop:gap-6"
            >
              {service.image && <ServiceIcon image={service.image} />}
              <ItemTitle
                underHeading={!!block.heading}
                className="text-2xl leading-[1.9375rem] font-semibold desktop:w-[312px] desktop:shrink-0"
              >
                {service.title}
              </ItemTitle>
              <p className="text-base leading-[1.625rem] text-text-600 desktop:flex-1">
                {service.summary}
              </p>
              <Link href={`/services/${service.slug}`} className={`${TEXT_LINK} self-start`}>
                Learn more
                <span className="sr-only">: {service.title}</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
