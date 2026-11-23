import { describe, expect, it } from 'vitest'

import { normalizeSlug, normalizeSlugInput } from '@/lib/slug'

describe('normalizeSlugInput (CMS-F08-S01-AC02)', () => {
  it.each([
    ['My Page', 'my-page'],
    ['MY-PAGE', 'my-page'],
    ['a   b', 'a-b'],
    ['my page ', 'my-page-'],
    ['', ''],
  ])('should convert %j to %j', (input, expected) => {
    expect(normalizeSlugInput(input)).toBe(expected)
  })

  it.each(['My Page!', 'a/b', 'a_b'])(
    'should keep other symbols in %j so the format check rejects them (AC03)',
    (input) => {
      expect(normalizeSlugInput(input)).toMatch(/[!/_]/)
    },
  )
})

describe('normalizeSlug', () => {
  it('should drop spaces around the value before converting', () => {
    expect(normalizeSlug('  My Page  ')).toBe('my-page')
  })

  it('should return an empty string for spaces only, so the required check fails', () => {
    expect(normalizeSlug('   ')).toBe('')
  })
})
