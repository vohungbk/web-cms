import { describe, expect, it, vi } from 'vitest'

import { validateSlug } from '@/collections/Pages'
import {
  SLUG_INVALID,
  SLUG_IN_USE,
  SLUG_REQUIRED,
  TITLE_REQUIRED,
  validateSlugFormat,
  validateTitle,
} from '@/lib/validation/page'

describe('validateTitle (CMS-F02-S03-AC01)', () => {
  it.each(['Home', ' About us ', 'A'])('should accept the title %j', (title) => {
    expect(validateTitle(title)).toBe(true)
  })

  it.each(['', '   ', undefined, null])('should return the required message for %j', (title) => {
    expect(validateTitle(title)).toBe(TITLE_REQUIRED)
  })
})

describe('validateSlugFormat (CMS-F02-S03-AC02, AC03)', () => {
  it.each(['my-page', 'home', 'a1-b2', '2026'])('should accept the slug %j', (slug) => {
    expect(validateSlugFormat(slug)).toBe(true)
  })

  it.each(['', undefined, null])('should return the required message for %j', (slug) => {
    expect(validateSlugFormat(slug)).toBe(SLUG_REQUIRED)
  })

  it.each(['My Page!', 'a/b', 'Hello', 'a--b', '-a', 'a-', 'a b', 'a_b', 'é'])(
    'should return the format message for %j',
    (slug) => {
      expect(validateSlugFormat(slug)).toBe(SLUG_INVALID)
    },
  )
})

describe('validateSlug uniqueness (CMS-F02-S03-AC04)', () => {
  const run = (slug: string, count: ReturnType<typeof vi.fn>) =>
    validateSlug(slug, {
      req: { payload: { count } },
    } as unknown as Parameters<typeof validateSlug>[1])

  it('should accept a slug nobody else uses', async () => {
    expect(await run('my-page', vi.fn().mockResolvedValue({ totalDocs: 0 }))).toBe(true)
  })

  it('should return the in-use message when another page has the slug', async () => {
    expect(await run('my-page', vi.fn().mockResolvedValue({ totalDocs: 1 }))).toBe(SLUG_IN_USE)
  })

  it('should not query the database when the format is wrong', async () => {
    const count = vi.fn()
    expect(await run('My Page!', count)).toBe(SLUG_INVALID)
    expect(count).not.toHaveBeenCalled()
  })
})
