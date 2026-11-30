import Link from 'next/link'

import { BAND_INNER, CARD_LINK, CARD_LIST, ItemTitle, ServiceIcon } from '@/components/HomeSections'
import { TEXT_LINK } from '@/lib/link-styles'
import { findAllServices } from '@/lib/services'

export const NO_SERVICES_MESSAGE = 'No services are available yet. Please check back soon.'

// Services catalogue of the Figma Services frame (PUB-F03-S01): the introduction above has its own
// bottom padding, so this section has no top padding. Cards are 3 across from 1024 px, 2 from
// 640 px and 1 below, with a 24 px gap. Every service is public, because services have no draft
// state (S09), and the order is the CMS sort order with title and id as tie breakers (S01-AC03, AC04).
// Without services a friendly message takes the place of the list and the layout stays the same (S07).
export async function ServicesCatalogue() {
  const services = await findAllServices()
  return (
    <section
      data-block-type="servicesList"
      className="px-4 pb-12 tablet:px-6 tablet:pb-16 desktop:px-10 desktop:pb-20"
    >
      <div className={BAND_INNER}>
        {services.length === 0 ? (
          <p className="text-base leading-[1.625rem] text-text-600">{NO_SERVICES_MESSAGE}</p>
        ) : (
          <ul className={CARD_LIST}>
            {services.map((service) => (
              <li
                key={service.id}
                data-testid="services-catalogue-item"
                className={`${CARD_LINK} relative flex flex-col gap-6 p-8`}
              >
                {service.image && <ServiceIcon image={service.image} />}
                <div className="flex flex-col gap-3">
                  <ItemTitle underHeading={false}>{service.title}</ItemTitle>
                  <p className="text-base leading-[1.625rem] text-text-600">{service.summary}</p>
                </div>
                {/* The whole card opens the detail page, and the link names it (PUB-F03-S03). */}
                <Link
                  href={`/services/${service.slug}`}
                  className={`${TEXT_LINK} self-start after:absolute after:inset-0`}
                >
                  Explore service
                  <span className="sr-only">: {service.title}</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
