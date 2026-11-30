import { RichText } from '@payloadcms/richtext-lexical/react'
import Link from 'next/link'

import { PAGE_H1, PAGE_LEAD } from '@/components/AboutSections'
import { BAND_INNER } from '@/components/HomeSections'
import { MediaImage } from '@/components/MediaImage'
import { isEmptyRichText } from '@/lib/blocks'
import { TEXT_LINK } from '@/lib/link-styles'
import { headingConverters } from '@/lib/rich-text-headings'
import { safeLinkConverters } from '@/lib/safe-link-converter'
import type { findService } from '@/lib/services'

type Service = NonNullable<Awaited<ReturnType<typeof findService>>>

// Service detail of the Figma Service detail frames (PUB-F03-S04): the introduction (back link,
// title as the h1, summary), the image, and the description. Sideways padding is 16, 24 from 640 px
// and 40 from 1024 px. The "Service at a glance" card, the "Our service" label and the closing
// call to action of the frame have no data in the CMS, so they are not drawn.
export function ServiceDetail({ service }: { service: Service }) {
  const { image, description } = service
  return (
    <>
      <section className="flex flex-col px-4 py-12 tablet:px-6 tablet:py-16 desktop:px-10 desktop:pt-12 desktop:pb-10">
        <div className={`${BAND_INNER} flex w-full flex-col gap-8 desktop:gap-6`}>
          <Link href="/services" className={`${TEXT_LINK} self-start`}>
            <span aria-hidden="true">&larr;</span>
            Back to services
          </Link>
          <h1 className={PAGE_H1}>{service.title}</h1>
          <p className={PAGE_LEAD}>{service.summary}</p>
        </div>
      </section>
      {image && (
        <section className="px-4 tablet:px-6 desktop:px-10">
          <div
            className={`${BAND_INNER} aspect-video overflow-hidden rounded-card desktop:aspect-auto desktop:h-[424px] [&_img]:size-full [&_img]:object-cover`}
          >
            <MediaImage media={image} sizes="(min-width: 1280px) 1200px, 100vw" priority />
          </div>
        </section>
      )}
      {description && !isEmptyRichText(description) && (
        <section className="px-4 py-12 tablet:px-6 tablet:py-16 desktop:px-10">
          <div className={BAND_INNER}>
            <div className="max-w-[752px] text-base leading-[1.625rem] text-text-600 [&_h2]:mt-4 [&_h2]:text-[1.625rem] [&_h2]:leading-[1.9375rem] [&_h2]:font-bold [&_h2]:text-text-900 tablet:[&_h2]:text-[2rem] tablet:[&_h2]:leading-[2.375rem] [&_:is(ul,ol)]:flex [&_:is(ul,ol)]:flex-col [&_:is(ul,ol)]:gap-2 [&_:is(ul,ol)]:pl-6 [&_ul]:list-disc [&_ol]:list-decimal">
              {/* The editor wraps the content in its own div, so the spacing goes on that div. */}
              <RichText
                className="flex flex-col gap-4"
                data={description}
                converters={({ defaultConverters }) => ({
                  ...defaultConverters,
                  ...safeLinkConverters,
                  ...headingConverters,
                })}
              />
            </div>
          </div>
        </section>
      )}
    </>
  )
}
