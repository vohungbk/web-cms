import type { Metadata } from 'next'

import { getSiteSettings } from '@/lib/site-settings'

type PageSeo = {
  title?: string | null
  description?: string | null
  canonicalUrl?: string | null
}

// The canonical URL typed by the administrator wins. Empty means the own public URL, which needs
// the site address. Without it no canonical is sent rather than a guessed one (CMS-F08-S07-AC04).
export const resolveCanonical = (
  canonicalUrl: string | null | undefined,
  slug: string,
  siteUrl?: string,
) => canonicalUrl?.trim() || (siteUrl ? `${siteUrl}/${slug}` : undefined)

// A page's own SEO value wins. An empty one falls back to the Site Settings default (CMS-F07-S08
// AC04, CMS-F08 R2).
export async function buildMetadata(page: PageSeo = {}): Promise<Metadata> {
  const { siteName, defaultSeoTitle, defaultSeoDescription, defaultSocialImage } =
    await getSiteSettings()
  const title = page.title?.trim() || defaultSeoTitle || siteName
  const description = page.description?.trim() || defaultSeoDescription || undefined
  const canonical = page.canonicalUrl?.trim()

  return {
    title,
    description,
    alternates: canonical ? { canonical } : undefined,
    openGraph: {
      title,
      description,
      images: defaultSocialImage?.url ? [defaultSocialImage.url] : undefined,
    },
  }
}
