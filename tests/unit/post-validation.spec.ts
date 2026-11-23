import { describe, expect, it, vi } from 'vitest'

import { validatePostSlug } from '@/collections/Posts'
import {
  SLUG_INVALID,
  SLUG_REQUIRED,
  TITLE_REQUIRED,
  validateSlugPattern,
  validateTitle,
} from '@/lib/validation/page'
import {
  POST_AUTHOR_MAX,
  POST_AUTHOR_TOO_LONG,
  POST_CONTENT_REQUIRED,
  POST_EXCERPT_MAX,
  POST_EXCERPT_REQUIRED,
  POST_EXCERPT_TOO_LONG,
  POST_SLUG_IN_USE,
  validatePostAuthor,
  validatePostContent,
  validatePostExcerpt,
} from '@/lib/validation/post'

const paragraph = (text?: string) => ({
  type: 'paragraph',
  children: text === undefined ? [] : [{ type: 'text', text }],
})
const editorState = (...children: unknown[]) => ({ root: { type: 'root', children } })

describe('post title validation (CMS-F04-S03-AC01)', () => {
  it.each(['Hello', ' A post ', 'A'])('should accept the title %j', (title) => {
    expect(validateTitle(title)).toBe(true)
  })

  it.each(['', '   ', undefined, null])('should return the required message for %j', (title) => {
    expect(validateTitle(title)).toBe(TITLE_REQUIRED)
  })
})

describe('post slug format (CMS-F04-S03-AC02, AC03, AC06)', () => {
  it.each(['my-page', 'hello', 'a1-b2', '2026'])('should accept the slug %j', (slug) => {
    expect(validateSlugPattern(slug)).toBe(true)
  })

  it.each(['', undefined, null])('should return the required message for %j', (slug) => {
    expect(validateSlugPattern(slug)).toBe(SLUG_REQUIRED)
  })

  it.each(['My Page!', 'a/b', 'Hello', 'a--b', '-a', 'a-', 'a b'])(
    'should return the format message for %j',
    (slug) => {
      expect(validateSlugPattern(slug)).toBe(SLUG_INVALID)
    },
  )
})

describe('validatePostSlug uniqueness (CMS-F04-S03-AC04, AC06)', () => {
  const run = (slug: string, count: ReturnType<typeof vi.fn>, id?: number) =>
    validatePostSlug(slug, {
      id,
      req: { payload: { count } },
    } as unknown as Parameters<typeof validatePostSlug>[1])

  it('should accept a slug nobody else uses', async () => {
    expect(await run('my-page', vi.fn().mockResolvedValue({ totalDocs: 0 }))).toBe(true)
  })

  it('should return the in-use message when another post has the slug', async () => {
    expect(await run('my-page', vi.fn().mockResolvedValue({ totalDocs: 1 }))).toBe(POST_SLUG_IN_USE)
  })

  it('should ignore the post being edited when it looks for another post with the slug', async () => {
    const count = vi.fn().mockResolvedValue({ totalDocs: 0 })

    expect(await run('my-page', count, 7)).toBe(true)
    expect(count.mock.calls[0][0].where).toEqual({
      slug: { equals: 'my-page' },
      id: { not_equals: 7 },
    })
  })

  it('should return the format message without a database lookup for an invalid slug', async () => {
    const count = vi.fn()

    expect(await run('My Page!', count)).toBe(SLUG_INVALID)
    expect(count).not.toHaveBeenCalled()
  })
})

describe('validatePostExcerpt (CMS-F04-S04-AC02, AC03)', () => {
  it('should accept an excerpt of exactly 300 characters', () => {
    expect(POST_EXCERPT_MAX).toBe(300)
    expect(validatePostExcerpt('a'.repeat(300))).toBe(true)
  })

  it('should return an error when the excerpt has 301 characters', () => {
    expect(validatePostExcerpt('a'.repeat(301))).toBe(POST_EXCERPT_TOO_LONG)
  })

  it.each(['', '   ', undefined, null])('should return the required message for %j', (value) => {
    expect(validatePostExcerpt(value)).toBe(POST_EXCERPT_REQUIRED)
  })
})

describe('validatePostContent (CMS-F04-S04-AC01, AC04)', () => {
  it('should accept text content when the post is published', () => {
    expect(validatePostContent(editorState(paragraph('Hello')), 'published')).toBe(true)
  })

  it('should count a non-text block, such as a list, as content', () => {
    const list = { type: 'list', children: [{ type: 'listitem', children: [] }] }
    expect(validatePostContent(editorState(list), 'published')).toBe(true)
  })

  it.each([
    ['no value', undefined],
    ['no nodes', editorState()],
    ['one empty paragraph', editorState(paragraph())],
    ['one paragraph with empty text', editorState(paragraph(''))],
  ])('should return an error for %s when the post is published', (_name, value) => {
    expect(validatePostContent(value, 'published')).toBe(POST_CONTENT_REQUIRED)
  })

  it.each(['draft', undefined])(
    'should let an empty content through when the status is %j',
    (status) => {
      expect(validatePostContent(editorState(paragraph()), status)).toBe(true)
      expect(validatePostContent(undefined, status)).toBe(true)
    },
  )
})

describe('validatePostAuthor (CMS-F04-S05-AC02, AC03)', () => {
  it('should accept a missing or empty author because it is optional', () => {
    expect(validatePostAuthor(undefined)).toBe(true)
    expect(validatePostAuthor(null)).toBe(true)
    expect(validatePostAuthor('')).toBe(true)
  })

  it('should accept an author of exactly 80 characters', () => {
    expect(POST_AUTHOR_MAX).toBe(80)
    expect(validatePostAuthor('a'.repeat(80))).toBe(true)
  })

  it('should return an error when the author has 81 characters', () => {
    expect(validatePostAuthor('a'.repeat(81))).toBe(POST_AUTHOR_TOO_LONG)
  })
})
