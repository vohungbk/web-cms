import { getPayload } from 'payload'

import config from '@/payload.config'

export const DEFAULT_SITE_NAME = 'Web CMS'

// Local API calls skip access rules: this is the public site reading settings (CMS-F07 R3).
// With no saved record yet, or an empty name, the site uses safe defaults (E4). A logo that has
// no usable file counts as no logo, so the header falls back to the site name (E1).
export async function getSiteSettings() {
  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({ slug: 'siteSettings', depth: 1 })
  const logo = typeof settings.logo === 'object' ? settings.logo : null
  const usable = Boolean(logo?.url && logo.width && logo.height)

  return {
    siteName: settings.siteName || DEFAULT_SITE_NAME,
    logo: usable ? logo : null,
    contactEmail: settings.contactEmail?.trim() || null,
    contactPhone: settings.contactPhone?.trim() || null,
    footerContent: hasText(settings.footerContent?.root) ? settings.footerContent : null,
  }
}

type LexicalNode = { type?: string; text?: string; children?: LexicalNode[] }

// An empty editor still saves one blank paragraph, so "has content" means some text is in it.
function hasText(node: LexicalNode | undefined): boolean {
  if (!node) return false
  if (node.type === 'text') return Boolean(node.text?.trim())
  return Boolean(node.children?.some(hasText))
}
