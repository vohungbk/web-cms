import { RichText } from '@payloadcms/richtext-lexical/react'

import { safeLinkConverters } from '@/lib/safe-link-converter'
import { getSiteSettings } from '@/lib/site-settings'

// Footer of every public page (CMS-F07 R3). Each item shows only when it has a value, and with
// nothing to show there is no footer at all (E2). A phone link keeps only dialable characters.
export async function SiteFooter() {
  const { contactEmail, contactPhone, footerContent } = await getSiteSettings()
  if (!contactEmail && !contactPhone && !footerContent) return null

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
      </div>
    </footer>
  )
}
