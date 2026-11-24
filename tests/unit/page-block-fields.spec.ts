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
  CTA_BUTTON_LABEL_REQUIRED,
  CTA_BUTTON_LINK_REQUIRED,
  CTA_TEXT_TOO_LONG,
  TESTIMONIAL_NAME_REQUIRED,
  TESTIMONIAL_NAME_TOO_LONG,
  TESTIMONIAL_QUOTE_REQUIRED,
  TESTIMONIAL_QUOTE_TOO_LONG,
  TESTIMONIAL_ROLE_TOO_LONG,
  validateCtaButtonLabel,
  validateCtaButtonLink,
  validateCtaText,
  validateOptionalBlockHeading,
  validateTestimonialName,
  validateTestimonialQuote,
  validateTestimonialRole,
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

describe('Hero default call to action (PUB-F01-S05-AC03)', () => {
  const heroField = (name: string) =>
    PAGE_BLOCKS.find((b) => b.slug === 'hero')?.fields.find(
      (f) => 'name' in f && f.name === name,
    ) as {
      defaultValue: string
    }

  it('should fill the button label with Contact us by default', () => {
    expect(heroField('buttonLabel').defaultValue).toBe('Contact us')
  })

  it('should point the button to the Contact page by default', () => {
    expect(heroField('buttonLink').defaultValue).toBe('/contact')
  })

  it('should accept the default label and link together', () => {
    expect(validateHeroButtonLabel('Contact us', { buttonLink: '/contact' })).toBe(true)
    expect(validateHeroButtonLink('/contact', { buttonLabel: 'Contact us' })).toBe(true)
  })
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

describe('Services list and Featured posts fields (CMS-F03-S06-AC01, AC02, AC04, AC05)', () => {
  it('should give the Services list a heading and a mode', () => {
    expect(fieldNames('servicesList')).toEqual(['heading', 'mode'])
  })

  it('should offer the modes all and featured, all by default', () => {
    const select = PAGE_BLOCKS.find((b) => b.slug === 'servicesList')?.fields.find(
      (f) => 'name' in f && f.name === 'mode',
    ) as { options: Array<{ value: string }>; defaultValue: string; required: boolean }
    expect(select.options.map((o) => o.value)).toEqual(['all', 'featured'])
    expect(select.defaultValue).toBe('all')
    expect(select.required).toBe(true)
  })

  it('should give Featured posts only an optional heading', () => {
    expect(fieldNames('featuredPosts')).toEqual(['heading'])
  })

  it.each(['', undefined, null, 'x'.repeat(100)])('should accept the block heading %j', (value) => {
    expect(validateOptionalBlockHeading(value)).toBe(true)
  })

  it('should reject a block heading of 101 characters', () => {
    expect(validateOptionalBlockHeading('x'.repeat(101))).toBe(HERO_HEADING_TOO_LONG)
  })
})

describe('CTA fields (CMS-F03-S07-AC01 to AC04)', () => {
  it('should give the CTA a heading, text, button label and button link', () => {
    expect(fieldNames('cta')).toEqual(['heading', 'text', 'buttonLabel', 'buttonLink'])
  })

  it.each(['', '   ', undefined, null])('should require a button label for %j', (value) => {
    expect(validateCtaButtonLabel(value)).toBe(CTA_BUTTON_LABEL_REQUIRED)
  })

  it.each(['', '   ', undefined, null])('should require a button link for %j', (value) => {
    expect(validateCtaButtonLink(value)).toBe(CTA_BUTTON_LINK_REQUIRED)
  })

  it.each(['/contact', 'https://example.com', 'mailto:a@b.com', 'tel:+84901234567', '#team'])(
    'should accept the destination %j',
    (link) => {
      expect(validateCtaButtonLink(link)).toBe(true)
    },
  )

  it.each(['javascript:alert(1)', 'data:text/html,x', 'contact'])(
    'should reject the destination %j',
    (link) => {
      expect(validateCtaButtonLink(link)).toBe(BLOCK_LINK_INVALID)
    },
  )

  it('should accept an empty or short text and reject 251 characters', () => {
    expect(validateCtaText('')).toBe(true)
    expect(validateCtaText('x'.repeat(250))).toBe(true)
    expect(validateCtaText('x'.repeat(251))).toBe(CTA_TEXT_TOO_LONG)
  })
})

describe('Testimonials fields (CMS-F03-S08-AC02, AC03)', () => {
  const entries = () =>
    PAGE_BLOCKS.find((b) => b.slug === 'testimonials')?.fields.find(
      (f) => 'name' in f && f.name === 'entries',
    ) as { minRows: number; fields: Array<{ name: string }> }

  it('should need at least one entry with a quote, name and role or company', () => {
    expect(entries().minRows).toBe(1)
    expect(entries().fields.map((f) => f.name)).toEqual(['quote', 'name', 'roleOrCompany'])
  })

  it.each(['', '  ', undefined])('should require a quote for %j', (value) => {
    expect(validateTestimonialQuote(value)).toBe(TESTIMONIAL_QUOTE_REQUIRED)
  })

  it.each(['', '  ', undefined])('should require a name for %j', (value) => {
    expect(validateTestimonialName(value)).toBe(TESTIMONIAL_NAME_REQUIRED)
  })

  it('should limit the quote, name and role or company', () => {
    expect(validateTestimonialQuote('x'.repeat(500))).toBe(true)
    expect(validateTestimonialQuote('x'.repeat(501))).toBe(TESTIMONIAL_QUOTE_TOO_LONG)
    expect(validateTestimonialName('x'.repeat(101))).toBe(TESTIMONIAL_NAME_TOO_LONG)
    expect(validateTestimonialRole('x'.repeat(101))).toBe(TESTIMONIAL_ROLE_TOO_LONG)
  })

  it('should accept an empty role or company', () => {
    expect(validateTestimonialRole('')).toBe(true)
    expect(validateTestimonialRole(undefined)).toBe(true)
  })
})

describe('Contact details fields (CMS-F03-S09-AC02)', () => {
  it('should have no values of its own', () => {
    expect(fieldNames('contactDetails')).toEqual([])
  })
})
