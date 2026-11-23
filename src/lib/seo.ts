import type { Metadata } from 'next'

import { getSiteSettings } from '@/lib/site-settings'

type PageSeo = { title?: string | null; description?: string | null }

// A page's own SEO value wins. An empty one falls back to the Site Settings default (CMS-F07-S08
// AC04, CMS-F08 R2). Pages do not have SEO fields yet, so today the defaults apply everywhere.
export async function buildMetadata(page: PageSeo = {}): Promise<Metadata> {
  const { siteName, defaultSeoTitle, defaultSeoDescription, defaultSocialImage } =
    await getSiteSettings()
  const title = page.title?.trim() || defaultSeoTitle || siteName
  const description = page.description?.trim() || defaultSeoDescription || undefined

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: defaultSocialImage?.url ? [defaultSocialImage.url] : undefined,
    },
  }
}
