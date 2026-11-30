import type { ImageKey } from './catalogue'
import type { doc } from './richtext'

export type PostSeed = {
  slug: string
  title: string
  excerpt: string
  author: string
  categories: string[]
  cover: ImageKey
  publishedAt: string
  content: ReturnType<typeof doc>
  seo: { title: string; description: string }
}
