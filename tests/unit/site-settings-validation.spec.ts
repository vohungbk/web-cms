import { describe, expect, it } from 'vitest'

import {
  SITE_NAME_REQUIRED,
  SITE_NAME_TOO_LONG,
  TAGLINE_TOO_LONG,
  validateSiteName,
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
