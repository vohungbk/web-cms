import { RichText } from '@payloadcms/richtext-lexical/react'
import Link from 'next/link'

import { MENU_ITEMS, menuItemsFor } from '@/lib/menu-items'
import { headingConverters } from '@/lib/rich-text-headings'
import { safeLinkConverters } from '@/lib/safe-link-converter'
import { socialLabel } from '@/lib/social-platforms'
import { getSiteSettings } from '@/lib/site-settings'

const COLUMN_HEADING = 'text-sm leading-5 font-semibold tracking-wide text-white uppercase'
const FOOTER_LINK =
  'inline-flex min-h-11 items-center text-ink-200 transition-colors hover:text-white hover:underline'

// Footer of every public page (CMS-F07 R3). Each item shows only when it has a value, and with
// nothing to show there is no footer at all (E2). A phone link keeps only dialable characters.
// The brand, the page links and the copyright line come from Site Settings and the same menu as
// the header, so the footer never links to a section that is switched off.
export async function SiteFooter() {
  const { siteName, contactEmail, contactPhone, footerContent, socialLinks, sections } =
    await getSiteSettings()
  if (!contactEmail && !contactPhone && !footerContent && socialLinks.length === 0) return null

  const pages = (sections ? menuItemsFor(sections) : MENU_ITEMS).filter(({ href }) => href !== '/')
  const hasContact = !!contactEmail || !!contactPhone

  return (
    <footer className="bg-ink-900 text-ink-200">
      <div className="mx-auto grid max-w-site gap-10 px-4 py-12 tablet:grid-cols-2 tablet:px-6 desktop:grid-cols-[2fr_1fr_1fr_1fr] desktop:gap-12 desktop:px-8 desktop:py-16">
        <div className="flex flex-col gap-4 tablet:col-span-2 desktop:col-span-1">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center self-start text-xl leading-7 font-semibold text-white"
          >
            {siteName}
          </Link>
          {footerContent && (
            <div className="max-w-[28rem] text-base leading-[1.625rem] [&_a]:text-white [&_a]:underline">
              <RichText
                data={footerContent}
                converters={({ defaultConverters }) => ({
                  ...defaultConverters,
                  ...safeLinkConverters,
                  ...headingConverters,
                })}
              />
            </div>
          )}
        </div>

        {pages.length > 0 && (
          <nav aria-label="Footer" className="flex flex-col gap-2">
            <h2 className={COLUMN_HEADING}>Explore</h2>
            <ul className="flex flex-col">
              {pages.map(({ label, href }) => (
                <li key={href}>
                  <Link href={href} className={FOOTER_LINK}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {hasContact && (
          <div className="flex flex-col gap-2">
            <h2 className={COLUMN_HEADING}>Contact</h2>
            <ul className="flex flex-col">
              {contactEmail && (
                <li>
                  <a href={`mailto:${contactEmail}`} className={`${FOOTER_LINK} break-all`}>
                    {contactEmail}
                  </a>
                </li>
              )}
              {contactPhone && (
                <li>
                  <a href={`tel:${contactPhone.replace(/[^\d+]/g, '')}`} className={FOOTER_LINK}>
                    {contactPhone}
                  </a>
                </li>
              )}
            </ul>
          </div>
        )}

        {socialLinks.length > 0 && (
          <div className="flex flex-col gap-2">
            <h2 className={COLUMN_HEADING}>Follow</h2>
            <ul aria-label="Social links" className="flex flex-col">
              {socialLinks.map(({ platform, url }, index) => (
                <li key={`${platform}-${index}`}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className={FOOTER_LINK}>
                    {socialLabel(platform)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="border-t border-ink-700">
        <p className="mx-auto max-w-site px-4 py-6 text-sm leading-[1.3125rem] tablet:px-6 desktop:px-8">
          &copy; {new Date().getFullYear()} {siteName}. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
