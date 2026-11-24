import { describe, expect, it } from 'vitest'

import { PAGE_BLOCKS } from '@/blocks/page-blocks'
import {
  BLOCK_LINK_INVALID,
  HERO_BUTTON_LABEL_REQUIRED,
  HERO_BUTTON_LINK_REQUIRED,
  HERO_HEADING_REQUIRED,
  HERO_HEADING_TOO_LONG,
  HERO_SUBHEADING_TOO_LONG,
  IMAGE_REQUIRED,
  IMAGE_TEXT_REQUIRED,
  RICH_TEXT_REQUIRED,
  validateHeroButtonLabel,
  validateHeroButtonLink,
  validateHeroHeading,
  validateHeroSubheading,
  validateRequiredImage,
  validateRichTextContent,
  validateImageWithTextText,
} from '@/lib/validation/page-blocks'

const fieldNames = (slug: string) =>
  PAGE_BLOCKS.find((block) => block.slug === slug)?.fields.map((field) =>
    'name' in field ? field.name : '',
  )

const doc = (...children: unknown[]) => ({
  root: { type: 'root', version: 1, format: '', indent: 0, direction: 'ltr', children },
})
const paragraph = (text?: string) => ({
  type: 'paragraph',
  version: 1,
  children: text ? [{ type: 'text', version: 1, text, format: 0, mode: 'normal', style: '' }] : [],
})

describe('block fields (CMS-F03-S04-AC01, S05-AC05)', () => {
  it('should give the Hero a heading, subheading, image and button', () => {
    expect(fieldNames('hero')).toEqual([
      'heading',
      'subheading',
      'image',
      'buttonLabel',
      'buttonLink',
    ])
  })

  it('should give the Rich text block a content field', () => {
    expect(fieldNames('richText')).toEqual(['content'])
  })

  it('should give Image with text an image, heading, text and image position', () => {
    expect(fieldNames('imageWithText')).toEqual([
      'imageWarning',
      'image',
      'heading',
      'text',
      'imagePosition',
    ])
  })
})

describe('validateHeroHeading (CMS-F03-S04-AC03)', () => {
  it.each(['a', 'x'.repeat(100)])('should accept a heading of %j characters', (value) => {
    expect(validateHeroHeading(value)).toBe(true)
  })

  it('should reject 101 characters', () => {
    expect(validateHeroHeading('x'.repeat(101))).toBe(HERO_HEADING_TOO_LONG)
  })

  it.each(['', '   ', undefined, null])('should require a heading for %j', (value) => {
    expect(validateHeroHeading(value)).toBe(HERO_HEADING_REQUIRED)
  })
})

describe('validateHeroSubheading (CMS-F03-S04-AC04)', () => {
  it.each(['', undefined, null, 'x'.repeat(250)])('should accept %j', (value) => {
    expect(validateHeroSubheading(value)).toBe(true)
  })

  it('should reject 251 characters', () => {
    expect(validateHeroSubheading('x'.repeat(251))).toBe(HERO_SUBHEADING_TOO_LONG)
  })
})

describe('Hero button (CMS-F03-S04-AC01)', () => {
  it('should accept no button at all', () => {
    expect(validateHeroButtonLabel('', { buttonLink: '' })).toBe(true)
    expect(validateHeroButtonLink(undefined, {})).toBe(true)
  })

  it('should accept a label with a link', () => {
    expect(validateHeroButtonLabel('Go', { buttonLink: '/contact' })).toBe(true)
    expect(validateHeroButtonLink('/contact', { buttonLabel: 'Go' })).toBe(true)
  })

  it('should require a link when only the label is set', () => {
    expect(validateHeroButtonLink('', { buttonLabel: 'Go' })).toBe(HERO_BUTTON_LINK_REQUIRED)
  })

  it('should require a label when only the link is set', () => {
    expect(validateHeroButtonLabel('', { buttonLink: '/contact' })).toBe(HERO_BUTTON_LABEL_REQUIRED)
  })

  it.each(['javascript:alert(1)', 'data:text/html,x', 'contact'])(
    'should reject the unsafe link %j',
    (link) => {
      expect(validateHeroButtonLink(link, { buttonLabel: 'Go' })).toBe(BLOCK_LINK_INVALID)
    },
  )
})

describe('validateRichTextContent (CMS-F03-S04-AC05)', () => {
  it('should accept text', () => {
    expect(validateRichTextContent(doc(paragraph('Hello')))).toBe(true)
  })

  it.each([undefined, null, doc(), doc(paragraph())])(
    'should require content for an empty editor %#',
    (value) => {
      expect(validateRichTextContent(value)).toBe(RICH_TEXT_REQUIRED)
    },
  )
})

describe('Image with text fields (CMS-F03-S05-AC05)', () => {
  it('should require an image', () => {
    expect(validateRequiredImage(null)).toBe(IMAGE_REQUIRED)
    expect(validateRequiredImage(3)).toBe(true)
  })

  it('should require text', () => {
    expect(validateImageWithTextText('  ')).toBe(IMAGE_TEXT_REQUIRED)
    expect(validateImageWithTextText('Story')).toBe(true)
  })

  it('should offer the positions left and right, left by default', () => {
    const select = PAGE_BLOCKS.find((b) => b.slug === 'imageWithText')?.fields.find(
      (f) => 'name' in f && f.name === 'imagePosition',
    ) as { options: Array<{ value: string }>; defaultValue: string }
    expect(select.options.map((o) => o.value)).toEqual(['left', 'right'])
    expect(select.defaultValue).toBe('left')
  })
})
