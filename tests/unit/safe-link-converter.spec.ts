import { describe, expect, it } from 'vitest'

import { isSafeUrl } from '@/lib/safe-link-converter'

describe('safe link check (CMS-F07-S05-AC03)', () => {
  it.each([
    'https://example.com/a?b=1',
    'http://example.com',
    'HTTPS://EXAMPLE.COM',
    'mailto:hi@example.com',
    'tel:+84281234',
    '/privacy',
    '#top',
  ])('should allow %j', (url) => {
    expect(isSafeUrl(url)).toBe(true)
  })

  it.each([
    'javascript:alert(1)',
    ' JavaScript:alert(1)',
    'java\tscript:alert(1)',
    'data:text/html;base64,AAAA',
    'vbscript:x',
    'example.com',
    '',
  ])('should block %j', (url) => {
    expect(isSafeUrl(url)).toBe(false)
  })
})
