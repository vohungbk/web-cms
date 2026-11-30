import { getPayload } from 'payload'

import { resolveSections } from '@/lib/sections'
import { isSafeUrl } from '@/lib/safe-link-converter'
import { usableMedia } from '@/lib/usable-media'
import config from '@/payload.config'

export const DEFAULT_SITE_NAME = 'Web CMS'

// Local API calls skip access rules: this is the public site reading settings (CMS-F07 R3).
// With no saved record yet, or an empty name, the site uses safe defaults (E4). A logo that has
// no usable file counts as no logo, so the header falls back to the site name (E1).
export async function getSiteSettings() {
  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({ slug: 'siteSettings', depth: 1 })
  const logo = usableMedia(settings.logo)
  const defaultSocialImage = usableMedia(settings.defaultSocialImage)

  return {
    siteName: settings.siteName || DEFAULT_SITE_NAME,
    // Sections that are switched on (PRT-F06). Unsaved values follow the template defaults.
    sections: resolveSections(settings.siteTemplate, settings.sections),
    siteTemplate:
      settings.siteTemplate === 'portfolio' ? ('portfolio' as const) : ('business' as const),
    // The call to action at the bottom of Portfolio pages (PRT-F05-S02). No label means no band.
    contactCta: {
      heading: settings.contactCta?.heading?.trim() || null,
      text: settings.contactCta?.text?.trim() || null,
      buttonLabel: settings.contactCta?.buttonLabel?.trim() || null,
    },
    logo,
    contactEmail: settings.contactEmail?.trim() || null,
    contactPhone: settings.contactPhone?.trim() || null,
    footerContent: hasText(settings.footerContent?.root) ? settings.footerContent : null,
    // A row without a platform or a safe URL is skipped, so the footer never shows a dead link.
    socialLinks: (settings.socialLinks ?? []).flatMap(({ platform, url }) =>
      platform && url && isSafeUrl(url) ? [{ platform, url: url.trim() }] : [],
    ),
    defaultSocialImage,
    defaultSeoTitle: settings.defaultSeoTitle?.trim() || null,
    defaultSeoDescription: settings.defaultSeoDescription?.trim() || null,
  }
}

type LexicalNode = { type?: string; text?: string; children?: LexicalNode[] }

// An empty editor still saves one blank paragraph, so "has content" means some text is in it.
function hasText(node: LexicalNode | undefined): boolean {
  if (!node) return false
  if (node.type === 'text') return Boolean(node.text?.trim())
  return Boolean(node.children?.some(hasText))
}
