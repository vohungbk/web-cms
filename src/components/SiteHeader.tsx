import Link from 'next/link'

import { MediaImage } from '@/components/MediaImage'
import { getSiteSettings } from '@/lib/site-settings'

// Brand area of every public page (CMS-F07 R3). The logo shows when there is one. Without a logo,
// or once the logo is deleted from Media, the site name is shown as text (E1).
export async function SiteHeader() {
  const { siteName, logo } = await getSiteSettings()

  return (
    <header className="border-b border-border-200">
      <div className="mx-auto flex min-h-16 max-w-site items-center px-4 tablet:px-6 desktop:px-8">
        <Link href="/" className="text-lg font-bold text-text-900">
          {logo ? (
            <span className="block w-32">
              <MediaImage media={{ ...logo, caption: null }} sizes="128px" />
            </span>
          ) : (
            siteName
          )}
        </Link>
      </div>
    </header>
  )
}
