import type { Block } from 'payload'

// The only block types an administrator can add to a page (CMS-F03 R4, F1 to F8). The fields of
// each block come with the stories that edit it (CMS-F03-S04 and later).
export const PAGE_BLOCKS: Block[] = [
  { slug: 'hero', labels: { singular: 'Hero', plural: 'Heroes' }, fields: [] },
  { slug: 'richText', labels: { singular: 'Rich text', plural: 'Rich text' }, fields: [] },
  {
    slug: 'imageWithText',
    labels: { singular: 'Image with text', plural: 'Images with text' },
    fields: [],
  },
  {
    slug: 'servicesList',
    labels: { singular: 'Services list', plural: 'Services lists' },
    fields: [],
  },
  {
    slug: 'featuredPosts',
    labels: { singular: 'Featured blog posts', plural: 'Featured blog posts' },
    fields: [],
  },
  { slug: 'cta', labels: { singular: 'Call to action', plural: 'Calls to action' }, fields: [] },
  {
    slug: 'testimonials',
    labels: { singular: 'Testimonials', plural: 'Testimonials' },
    fields: [],
  },
  {
    slug: 'contactDetails',
    labels: { singular: 'Contact details', plural: 'Contact details' },
    fields: [],
  },
]

export const PAGE_BLOCK_SLUGS: string[] = PAGE_BLOCKS.map((block) => block.slug)
