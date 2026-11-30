import Link from 'next/link'

import { MainMenu } from '@/components/MainMenu'
import { MediaImage } from '@/components/MediaImage'
import { TOUCH_TARGET } from '@/lib/link-styles'
import { MENU_ITEMS, menuItemsFor } from '@/lib/menu-items'
import { getSiteSettings } from '@/lib/site-settings'

// Brand area of every public page (CMS-F07 R3). The logo shows when there is one. Without a logo,
// or once the logo is deleted from Media, the site name is shown as text (E1).
export async function SiteHeader() {
  const { siteName, logo, sections } = await getSiteSettings()
  // A site with no section information shows the full menu.
  const items = sections ? menuItemsFor(sections) : MENU_ITEMS

  // Sticky, not fixed, so the header keeps its place in the flow and never covers content. The
  // background is solid: a blur filter here would trap the fixed menu drawer inside the header.
  return (
    <header className="sticky top-0 z-40 border-b border-border-200 bg-white">
      <div className="mx-auto flex min-h-20 max-w-site desktop:min-h-22 items-center px-4 tablet:px-6 desktop:px-8">
        <Link
          href="/"
          className={`${TOUCH_TARGET} gap-3 text-xl leading-7 font-semibold text-text-900`}
        >
          {logo ? (
            <span className="block size-8 shrink-0 overflow-hidden rounded-control [&_img]:size-full [&_img]:object-cover">
              {/* The site name sits next to the logo, so the logo is decorative. */}
              <MediaImage media={{ ...logo, caption: null }} sizes="128px" decorative priority />
            </span>
          ) : (
            // Default avatar of the Figma header: 32 px tile, radius 8, with the first letter.
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-control bg-primary-600 text-base font-semibold text-white"
            >
              {siteName.charAt(0).toUpperCase()}
            </span>
          )}
          <span>{siteName}</span>
        </Link>
        <MainMenu items={items} />
      </div>
    </header>
  )
}
