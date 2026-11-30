import type { Metadata } from 'next'

import { getSiteSettings } from '@/lib/site-settings'
import { usableMedia } from '@/lib/usable-media'
import type { Media, Page, Post, Project, Service } from '@/payload-types'

type PageSeo = {
  title?: string | null
  description?: string | null
  canonicalUrl?: string | null
  image?: number | Media | null
}

// The canonical URL typed by the administrator wins. Empty means the own public URL (`path` starts
// with a slash), which needs the site address. Without it no canonical is sent rather than a
// guessed one (CMS-F08-S07-AC04, PUB-F09-S03-AC03).
export const resolveCanonical = (
  canonicalUrl: string | null | undefined,
  path: string,
  siteUrl?: string,
) => canonicalUrl?.trim() || (siteUrl ? `${siteUrl}${path}` : undefined)

// The SEO values of a CMS page at `path`. The page can be missing: the defaults then apply.
export const pageSeo = (
  page: { seo?: Page['seo'] | null } | null | undefined,
  path: string,
  siteUrl?: string,
): PageSeo => ({
  title: page?.seo?.title,
  description: page?.seo?.description,
  image: page?.seo?.image,
  canonicalUrl: resolveCanonical(page?.seo?.canonicalUrl, path, siteUrl),
})

// The SEO values of a post (PUB-F05-S07). An empty one falls back to the title, the excerpt and the
// featured image of the post. buildMetadata then falls back to the Site Settings defaults.
export const postSeo = (
  post: Pick<Post, 'title' | 'slug' | 'excerpt' | 'featuredImage'> & { seo?: Post['seo'] | null },
  siteUrl?: string,
): PageSeo => ({
  title: post.seo?.title?.trim() || post.title,
  description: post.seo?.description?.trim() || post.excerpt,
  image: usableMedia(post.seo?.image) ?? post.featuredImage,
  canonicalUrl: resolveCanonical(post.seo?.canonicalUrl, `/blog/${post.slug}`, siteUrl),
})

// The SEO values of a project (PRT-F04-S08). An empty one falls back to the title, the summary and
// the cover image of the project. buildMetadata then falls back to the Site Settings defaults.
export const projectSeo = (
  project: Pick<Project, 'title' | 'slug' | 'summary'> & {
    coverImage?: PageSeo['image']
    seo?: Project['seo'] | null
  },
  siteUrl?: string,
): PageSeo => ({
  title: project.seo?.title?.trim() || project.title,
  description: project.seo?.description?.trim() || project.summary,
  image: usableMedia(project.seo?.image) ?? project.coverImage,
  canonicalUrl: resolveCanonical(project.seo?.canonicalUrl, `/projects/${project.slug}`, siteUrl),
})

// The SEO values of a service (PUB-F03-S05). Services have no SEO fields, so the title, the summary
// and the image of the service stand in. buildMetadata falls back to the Site Settings defaults.
export const serviceSeo = (
  service: Pick<Service, 'title' | 'slug' | 'summary'> & { image?: PageSeo['image'] },
  siteUrl?: string,
): PageSeo => ({
  title: service.title,
  description: service.summary,
  image: service.image,
  canonicalUrl: siteUrl ? `${siteUrl}/services/${service.slug}` : undefined,
})

// Outside production, and in a draft preview, no page is indexed (PUB-F09-S09-AC04, CMS-F10 R5).
export const robotsMeta = (
  appEnv: 'local' | 'staging' | 'production',
  previewing: boolean,
): Metadata['robots'] =>
  previewing || appEnv !== 'production' ? { index: false, follow: false } : undefined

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
      url: canonical,
      title,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  }
}
