import { describe, expect, it, vi } from 'vitest'

import { Pages, validateSlug } from '@/collections/Pages'
import {
  CANONICAL_URL_INVALID,
  PAGE_SEO_DESCRIPTION_TOO_LONG,
  PAGE_SEO_TITLE_TOO_LONG,
  SLUG_INVALID,
  SLUG_IN_USE,
  SLUG_REQUIRED,
  SLUG_RESERVED,
  RESERVED_SLUGS,
  TITLE_REQUIRED,
  validateCanonicalUrl,
  validateSeoDescription,
  validateSeoTitle,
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

describe('reserved slugs (CMS-F08-S01-AC04)', () => {
  it.each(RESERVED_SLUGS)('should return the reserved message for %j', (slug) => {
    expect(validateSlugFormat(slug)).toBe(SLUG_RESERVED)
  })

  it.each(['admin-panel', 'my-blog', 'api2'])(
    'should accept %j, which only contains a reserved word',
    (slug) => {
      expect(validateSlugFormat(slug)).toBe(true)
    },
  )

  it('should not query the database for a reserved slug', async () => {
    const count = vi.fn()
    const result = await validateSlug('admin', {
      req: { payload: { count } },
    } as unknown as Parameters<typeof validateSlug>[1])
    expect(result).toBe(SLUG_RESERVED)
    expect(count).not.toHaveBeenCalled()
  })
})

describe('slug uniqueness scope (CMS-F08-S02-AC04, AC05)', () => {
  it('should count only inside the pages collection and skip the page being edited', async () => {
    const count = vi.fn().mockResolvedValue({ totalDocs: 0 })
    await validateSlug('my-page', {
      id: 7,
      req: { payload: { count } },
    } as unknown as Parameters<typeof validateSlug>[1])
    expect(count).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'pages',
        where: { slug: { equals: 'my-page' }, id: { not_equals: 7 } },
      }),
    )
  })
})

describe('slug field hook (CMS-F08-S01-AC02, AC06)', () => {
  const slugField = Pages.fields.find((f) => 'name' in f && f.name === 'slug') as {
    hooks: { beforeValidate: Array<(args: { value: unknown }) => unknown> }
  }
  const run = (value: unknown) => slugField.hooks.beforeValidate[0]({ value })

  it('should convert uppercase and spaces on the server', () => {
    expect(run(' My Page ')).toBe('my-page')
  })

  it('should leave a missing slug alone so the required check reports it', () => {
    expect(run(undefined)).toBeUndefined()
  })
})

describe('validateSeoTitle (CMS-F08-S04-AC01 to AC05)', () => {
  it.each([undefined, null, '', '   '])('should accept the empty value %j', (value) => {
    expect(validateSeoTitle(value)).toBe(true)
  })

  it('should accept a title of exactly 60 characters', () => {
    expect(validateSeoTitle('a'.repeat(60))).toBe(true)
  })

  it('should return the too long message for 61 characters', () => {
    expect(validateSeoTitle('a'.repeat(61))).toBe(PAGE_SEO_TITLE_TOO_LONG)
  })

  it('should return the too long message for a very long title', () => {
    expect(validateSeoTitle('a'.repeat(5000))).toBe(PAGE_SEO_TITLE_TOO_LONG)
  })

  it('should not count the spaces around the title', () => {
    expect(validateSeoTitle(` ${'a'.repeat(60)} `)).toBe(true)
  })
})

describe('validateSeoDescription (CMS-F08-S05-AC01 to AC05)', () => {
  it.each([undefined, null, '', '   '])('should accept the empty value %j', (value) => {
    expect(validateSeoDescription(value)).toBe(true)
  })

  it('should accept a description of exactly 160 characters', () => {
    expect(validateSeoDescription('a'.repeat(160))).toBe(true)
  })

  it('should return the too long message for 161 characters', () => {
    expect(validateSeoDescription('a'.repeat(161))).toBe(PAGE_SEO_DESCRIPTION_TOO_LONG)
  })

  it('should return the too long message for a very long description', () => {
    expect(validateSeoDescription('a'.repeat(5000))).toBe(PAGE_SEO_DESCRIPTION_TOO_LONG)
  })
})

describe('validateCanonicalUrl (CMS-F08-S07-AC01 to AC03, AC05)', () => {
  it.each([undefined, null, '', '   '])('should accept the empty value %j', (value) => {
    expect(validateCanonicalUrl(value)).toBe(true)
  })

  it.each(['https://example.com/about', 'http://example.com', ' https://example.com/a?b=1#c '])(
    'should accept the absolute URL %j',
    (url) => {
      expect(validateCanonicalUrl(url)).toBe(true)
    },
  )

  it.each(['example.com', '/about', 'not a url', 'javascript:alert(1)', 'ftp://example.com'])(
    'should return the invalid message for %j',
    (url) => {
      expect(validateCanonicalUrl(url)).toBe(CANONICAL_URL_INVALID)
    },
  )
})
