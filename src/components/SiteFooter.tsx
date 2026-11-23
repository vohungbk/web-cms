import { RichText } from '@payloadcms/richtext-lexical/react'

import { safeLinkConverters } from '@/lib/safe-link-converter'
import { socialLabel } from '@/lib/social-platforms'
import { getSiteSettings } from '@/lib/site-settings'

// Footer of every public page (CMS-F07 R3). Each item shows only when it has a value, and with
// nothing to show there is no footer at all (E2). A phone link keeps only dialable characters.
export async function SiteFooter() {
  const { contactEmail, contactPhone, footerContent, socialLinks } = await getSiteSettings()
  if (!contactEmail && !contactPhone && !footerContent && socialLinks.length === 0) return null

  return (
    <footer className="border-t border-border-200 bg-surface-50">
      <div className="mx-auto flex max-w-site flex-col gap-4 px-4 py-8 text-text-600 tablet:px-6 desktop:px-8">
        {footerContent && (
          <RichText
            data={footerContent}
            converters={({ defaultConverters }) => ({
              ...defaultConverters,
              ...safeLinkConverters,
            })}
          />
        )}
        {(contactEmail || contactPhone) && (
          <ul className="flex flex-col gap-2 tablet:flex-row tablet:gap-6">
            {contactEmail && (
              <li>
                <a href={`mailto:${contactEmail}`} className="text-primary-600 hover:underline">
                  {contactEmail}
                </a>
              </li>
            )}
            {contactPhone && (
              <li>
                <a
                  href={`tel:${contactPhone.replace(/[^\d+]/g, '')}`}
                  className="text-primary-600 hover:underline"
                >
                  {contactPhone}
                </a>
              </li>
            )}
          </ul>
        )}
        {socialLinks.length > 0 && (
          <ul aria-label="Social links" className="flex flex-wrap gap-x-6 gap-y-2">
            {socialLinks.map(({ platform, url }, index) => (
              <li key={`${platform}-${index}`}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-600 hover:underline"
                >
                  {socialLabel(platform)}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </footer>
  )
}
