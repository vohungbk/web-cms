import { describe, expect, it } from 'vitest'

import {
  CONTACT_EMAIL_INVALID,
  CONTACT_PHONE_INVALID,
  CONTACT_PHONE_TOO_LONG,
  SEO_DESCRIPTION_TOO_LONG,
  SEO_TITLE_TOO_LONG,
  SOCIAL_LINK_INVALID,
  SITE_NAME_REQUIRED,
  SITE_NAME_TOO_LONG,
  TAGLINE_TOO_LONG,
  validateContactEmail,
  validateContactPhone,
  validateDefaultSeoDescription,
  validateDefaultSeoTitle,
  validateSiteName,
  validateSocialLinkUrl,
  validateTagline,
} from '@/lib/validation/site-settings'

describe('site name (CMS-F07-S02-AC02, AC05)', () => {
  it.each([undefined, null, '', '   '])('should require a value, got %j', (value) => {
    expect(validateSiteName(value)).toBe(SITE_NAME_REQUIRED)
  })

  it('should accept 80 characters', () => {
    expect(validateSiteName('a'.repeat(80))).toBe(true)
  })

  it('should reject 81 characters', () => {
    expect(validateSiteName('a'.repeat(81))).toBe(SITE_NAME_TOO_LONG)
  })
})

describe('tagline (CMS-F07-S02-AC05)', () => {
  it.each([undefined, null, ''])('should be optional, got %j', (value) => {
    expect(validateTagline(value)).toBe(true)
  })

  it('should accept 120 characters', () => {
    expect(validateTagline('a'.repeat(120))).toBe(true)
  })

  it('should reject 121 characters', () => {
    expect(validateTagline('a'.repeat(121))).toBe(TAGLINE_TOO_LONG)
  })
})

describe('contact email (CMS-F07-S03-AC02, AC05)', () => {
  it.each(['user@example.com', 'first.last+tag@sub.example.co'])(
    'should accept a valid email, got %j',
    (value) => {
      expect(validateContactEmail(value)).toBe(true)
    },
  )

  it.each(['user@', '@example.com', 'a b@example.com', 'user', 'user@@example.com'])(
    'should reject an invalid email, got %j',
    (value) => {
      expect(validateContactEmail(value)).toBe(CONTACT_EMAIL_INVALID)
    },
  )

  it.each([undefined, null, '', '   '])('should be optional, got %j', (value) => {
    expect(validateContactEmail(value)).toBe(true)
  })
})

describe('contact phone (CMS-F07-S03-AC03, AC04, AC05)', () => {
  it.each(['+84 (28) 1234-5678', '0123.456.789', '123'])(
    'should accept digits, spaces, plus, hyphen, dot and round brackets, got %j',
    (value) => {
      expect(validateContactPhone(value)).toBe(true)
    },
  )

  it('should accept 30 characters', () => {
    expect(validateContactPhone('1'.repeat(30))).toBe(true)
  })

  it('should reject 31 characters', () => {
    expect(validateContactPhone('1'.repeat(31))).toBe(CONTACT_PHONE_TOO_LONG)
  })

  it.each(['call me', '0123#45', '012*345', '012;345', '[012] 345', '012_345'])(
    'should reject other characters, got %j',
    (value) => {
      expect(validateContactPhone(value)).toBe(CONTACT_PHONE_INVALID)
    },
  )

  it.each([undefined, null, '', '   '])('should be optional, got %j', (value) => {
    expect(validateContactPhone(value)).toBe(true)
  })
})

describe('social link URL (CMS-F07-S04-AC04)', () => {
  it.each(['https://facebook.com/acme', 'http://example.com', ' https://x.com/acme '])(
    'should accept %j',
    (value) => {
      expect(validateSocialLinkUrl(value)).toBe(true)
    },
  )

  it.each([
    ['not a link', 'acme'],
    ['no scheme', 'facebook.com/acme'],
    ['script scheme', 'javascript:alert(1)'],
    ['mail scheme', 'mailto:hi@acme.test'],
    ['no domain', 'https://localhost'],
    ['spaces only', '   '],
    ['empty', ''],
    ['missing', undefined],
  ])('should reject %s', (_name, value) => {
    expect(validateSocialLinkUrl(value)).toBe(SOCIAL_LINK_INVALID)
  })
})

describe('default SEO values (CMS-F07-S06-AC03)', () => {
  it.each([undefined, null, ''])('should be optional, got %j', (value) => {
    expect(validateDefaultSeoTitle(value)).toBe(true)
    expect(validateDefaultSeoDescription(value)).toBe(true)
  })

  it('should accept a title of 60 characters and reject 61', () => {
    expect(validateDefaultSeoTitle('a'.repeat(60))).toBe(true)
    expect(validateDefaultSeoTitle('a'.repeat(61))).toBe(SEO_TITLE_TOO_LONG)
  })

  it('should accept a description of 160 characters and reject 161', () => {
    expect(validateDefaultSeoDescription('a'.repeat(160))).toBe(true)
    expect(validateDefaultSeoDescription('a'.repeat(161))).toBe(SEO_DESCRIPTION_TOO_LONG)
  })
})
