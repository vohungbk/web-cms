import { getPayload } from 'payload'

import config from '../../../src/payload.config'

export const paragraph = (text?: string) => ({
  type: 'paragraph',
  version: 1,
  format: '',
  indent: 0,
  direction: 'ltr' as const,
  children: text ? [{ type: 'text', version: 1, text, format: 0, mode: 'normal', style: '' }] : [],
})

export const heading = (tag: string, text: string) => ({
  type: 'heading',
  tag,
  version: 1,
  format: '',
  indent: 0,
  direction: 'ltr' as const,
  children: [{ type: 'text', version: 1, text, format: 0, mode: 'normal', style: '' }],
})

export const content = (...children: ReturnType<typeof paragraph>[]) => ({
  root: {
    type: 'root',
    version: 1,
    format: '' as const,
    indent: 0,
    direction: 'ltr' as const,
    children,
  },
})

export async function createPost(
  tag: string,
  slug: string,
  status: 'draft' | 'published',
  extra: {
    title?: string
    publishedAt?: string
    withContent?: boolean
    featuredImage?: number
    seo?: { title?: string; description?: string; image?: number; canonicalUrl?: string }
  } = {},
) {
  const payload = await getPayload({ config })
  return payload.create({
    collection: 'posts',
    data: {
      title: extra.title ?? `${tag} ${slug}`,
      slug,
      excerpt: `${tag} excerpt of ${slug}`,
      content:
        status === 'published' || extra.withContent ? content(paragraph(`${tag} body`)) : undefined,
      _status: status,
      ...(extra.publishedAt ? { publishedAt: extra.publishedAt } : {}),
      ...(extra.featuredImage ? { featuredImage: extra.featuredImage } : {}),
      ...(extra.seo ? { seo: extra.seo } : {}),
    },
  })
}

export async function findPost(slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'posts',
    where: { slug: { equals: slug } },
    draft: true,
    depth: 0,
    limit: 1,
  })
  return docs[0]
}
