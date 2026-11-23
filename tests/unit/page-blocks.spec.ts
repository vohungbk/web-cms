import type { BlocksField, CollectionConfig } from 'payload'
import { describe, expect, it } from 'vitest'

import { PAGE_BLOCKS, PAGE_BLOCK_SLUGS } from '@/blocks/page-blocks'
import { Pages } from '@/collections/Pages'
import { MAX_BLOCKS, keepKnownBlocks } from '@/lib/blocks'

const layoutField = (config: CollectionConfig) =>
  config.fields.find((f): f is BlocksField => 'name' in f && f.name === 'layout')

describe('page blocks (CMS-F03-S01)', () => {
  it('should list only the supported block types (AC01, R4)', () => {
    expect(PAGE_BLOCK_SLUGS).toEqual([
      'hero',
      'richText',
      'imageWithText',
      'servicesList',
      'featuredPosts',
      'cta',
      'testimonials',
      'contactDetails',
    ])
  })

  it('should give every block type a label for the Add block menu (AC01)', () => {
    for (const block of PAGE_BLOCKS) expect(block.labels?.singular).toBeTruthy()
  })

  it('should offer exactly the supported types on the page layout field (AC01)', () => {
    const slugs = layoutField(Pages)?.blocks.map((block) => (block as { slug: string }).slug)
    expect(slugs).toEqual(PAGE_BLOCK_SLUGS)
  })

  it('should use the custom layout editor for the layout field (S13, S02)', () => {
    expect(layoutField(Pages)?.admin?.components?.Field).toBe('/components/LayoutField#LayoutField')
  })
})

describe('block limit (CMS-F03-S12-AC02)', () => {
  it('should allow at most 30 blocks on a page', () => {
    expect(MAX_BLOCKS).toBe(30)
    expect(layoutField(Pages)?.maxRows).toBe(30)
  })
})

describe('blocks of a removed type (CMS-F03-S11)', () => {
  const stored = [
    { id: 'a', blockType: 'hero' },
    { id: 'b', blockType: 'gallery' },
    { id: 'c', blockType: 'cta' },
  ]

  it('should keep the stored order and drop the unknown blocks without a crash (AC02)', () => {
    expect(keepKnownBlocks(stored, PAGE_BLOCK_SLUGS).map((b) => b.id)).toEqual(['a', 'c'])
  })

  it('should return nothing for a page with no layout (AC02)', () => {
    expect(keepKnownBlocks(null, PAGE_BLOCK_SLUGS)).toEqual([])
  })
})
