import Link from 'next/link'

import { CtaBand } from '@/components/AboutSections'
import { BUTTON } from '@/components/BlockRenderer'
import { getSiteSettings } from '@/lib/site-settings'

const DEFAULT_HEADING = "Let's work together"

// The call to action at the bottom of the pages of a Portfolio site (PRT-F05-S02, S03-AC02). The
// button always opens the Contact page, which is a fixed page of the site and is never unpublished.
// A Business site, or a button label left empty in Site Settings, shows nothing. The band does not
// depend on the testimonials, so it stays when there are none (PRT-F05 E1).
export async function SiteContactCta() {
  const { siteTemplate, contactCta } = await getSiteSettings()
  // A site with no template information is a Business site.
  if (siteTemplate !== 'portfolio' || !contactCta?.buttonLabel) return null

  return (
    <CtaBand heading={contactCta.heading ?? DEFAULT_HEADING} text={contactCta.text}>
      <Link href="/contact" className={`${BUTTON} min-h-12 shrink-0 desktop:self-center`}>
        {contactCta.buttonLabel}
      </Link>
    </CtaBand>
  )
}
