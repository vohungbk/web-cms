import type { Metadata } from 'next'

import { getSiteSettings } from '@/lib/site-settings'
import { usableMedia } from '@/lib/usable-media'
import type { Media, Post } from '@/payload-types'

type PageSeo = {
  title?: string | null
  description?: string | null
  canonicalUrl?: string | null
  image?: number | Media | null
}

// The canonical URL typed by the administrator wins. Empty means the own public URL, which needs
// the site address. Without it no canonical is sent rather than a guessed one (CMS-F08-S07-AC04).
export const resolveCanonical = (
  canonicalUrl: string | null | undefined,
  slug: string,
  siteUrl?: string,
) => canonicalUrl?.trim() || (siteUrl ? `${siteUrl}/${slug}` : undefined)

// The SEO values of a post (PUB-F05-S07). An empty one falls back to the title, the excerpt and the
// featured image of the post. buildMetadata then falls back to the Site Settings defaults.
export const postSeo = (
  post: Pick<Post, 'title' | 'excerpt' | 'featuredImage'> & { seo?: Post['seo'] | null },
): PageSeo => ({
  title: post.seo?.title?.trim() || post.title,
  description: post.seo?.description?.trim() || post.excerpt,
  image: usableMedia(post.seo?.image) ?? post.featuredImage,
})

// A page's own SEO value wins. An empty one falls back to the Site Settings default (CMS-F07-S08
// AC04, CMS-F08 R2).
export async function buildMetadata(page: PageSeo = {}): Promise<Metadata> {
  const { siteName, defaultSeoTitle, defaultSeoDescription, defaultSocialImage } =
    await getSiteSettings()
  const title = page.title?.trim() || defaultSeoTitle || siteName
  const description = page.description?.trim() || defaultSeoDescription || undefined
  const canonical = page.canonicalUrl?.trim()
  // An image of the page that is deleted or has no file falls back to the default (CMS-F08 E4).
  const imageUrl = usableMedia(page.image)?.url ?? defaultSocialImage?.url

  return {
    title,
    description,
    alternates: canonical ? { canonical } : undefined,
    openGraph: {
      title,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  }
}
