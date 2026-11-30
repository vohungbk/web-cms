import type { Field } from 'payload'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }))
const { findPublishedPages } = vi.hoisted(() => ({ findPublishedPages: vi.fn() }))
const { findPublishedPosts } = vi.hoisted(() => ({ findPublishedPosts: vi.fn() }))
const { getEnv } = vi.hoisted(() => ({ getEnv: vi.fn() }))

// The sections of the site do not matter here: none is switched off.
vi.mock('@/lib/site-settings', () => ({ getSiteSettings: vi.fn().mockResolvedValue({}) }))
vi.mock('next/cache', () => ({ revalidatePath }))
vi.mock('@/lib/published-pages', () => ({ findPublishedPages }))
vi.mock('@/lib/published-posts', () => ({ findPublishedPosts }))
vi.mock('@/lib/env', () => ({ getEnv }))

import sitemap from '@/app/sitemap'
import { Posts } from '@/collections/Posts'
import { revalidateAfterPostChange, revalidateAfterPostDelete } from '@/hooks/revalidate-post'
import { setPublishedDate } from '@/hooks/set-published-date'
import { formatPublishedDate } from '@/lib/format-date'

type ChangeArgs = Parameters<typeof revalidateAfterPostChange>[0]
type DeleteArgs = Parameters<typeof revalidateAfterPostDelete>[0]
type DateArgs = Parameters<typeof setPublishedDate>[0]

const setDate = (data: Record<string, unknown>, originalDoc?: Record<string, unknown>) =>
  setPublishedDate({ data, originalDoc } as DateArgs) as Record<string, unknown>

beforeEach(() => {
  revalidatePath.mockReset()
  findPublishedPages.mockReset().mockResolvedValue([])
  findPublishedPosts.mockReset()
  getEnv.mockReset()
})

describe('published date (CMS-F04-S06)', () => {
  it('should set the current date when a post is published for the first time (AC02)', () => {
    const before = Date.now()
    const result = setDate({ _status: 'published' })
    const stored = new Date(result.publishedAt as string).getTime()
    expect(stored).toBeGreaterThanOrEqual(before)
    expect(stored).toBeLessThanOrEqual(Date.now())
  })

  it('should keep the date the administrator typed (AC03)', () => {
    const data = { _status: 'published', publishedAt: '2026-01-01T00:00:00.000Z' }
    expect(setDate(data).publishedAt).toBe('2026-01-01T00:00:00.000Z')
  })

  it('should not overwrite the stored date when an update sends only the status (AC01)', () => {
    const result = setDate(
      { _status: 'published' },
      { publishedAt: '2026-01-01T00:00:00.000Z', _status: 'draft' },
    )
    expect(result.publishedAt).toBeUndefined()
  })

  it('should not set a date when the post stays a draft (AC04)', () => {
    expect(setDate({ _status: 'draft' }).publishedAt).toBeUndefined()
  })

  it('should show the date field only when the post has a date (AC04)', () => {
    const field = Posts.fields.find(
      (f): f is Field & { name: string } => 'name' in f && f.name === 'publishedAt',
    )
    const condition = field?.admin?.condition
    expect(condition?.({ publishedAt: '2026-01-01T00:00:00.000Z' }, {}, {} as never)).toBe(true)
    expect(condition?.({}, {}, {} as never)).toBe(false)
  })

  it('should format the date the same way on every machine (AC05)', () => {
    expect(formatPublishedDate('2026-03-01T23:30:00.000Z')).toBe('1 March 2026')
  })
})

describe('revalidate hooks (CMS-F04-S08, S09)', () => {
  it('should refresh the Blog, the post and the sitemap when a post is published', () => {
    revalidateAfterPostChange({
      doc: { slug: 'news', _status: 'published' },
      previousDoc: { slug: 'news', _status: 'draft' },
    } as ChangeArgs)
    expect(revalidatePath.mock.calls).toEqual([
      ['/blog/news'],
      ['/blog'],
      ['/sitemap.xml'],
      ['/', 'layout'],
    ])
  })

  it('should refresh the same paths when a post is unpublished (S09-AC01)', () => {
    revalidateAfterPostChange({
      doc: { slug: 'news', _status: 'draft' },
      previousDoc: { slug: 'news', _status: 'published' },
    } as ChangeArgs)
    expect(revalidatePath.mock.calls).toEqual([
      ['/blog/news'],
      ['/blog'],
      ['/sitemap.xml'],
      ['/', 'layout'],
    ])
  })

  it('should refresh the old slug when a published post is renamed', () => {
    revalidateAfterPostChange({
      doc: { slug: 'new', _status: 'published' },
      previousDoc: { slug: 'old', _status: 'published' },
    } as ChangeArgs)
    expect(revalidatePath.mock.calls.map(([path]) => path)).toEqual([
      '/blog/new',
      '/blog/old',
      '/blog',
      '/sitemap.xml',
      '/',
    ])
  })

  it('should not refresh when a post that was never published is saved as a draft', () => {
    revalidateAfterPostChange({
      doc: { slug: 'news', _status: 'draft' },
      previousDoc: { slug: 'news', _status: 'draft' },
    } as ChangeArgs)
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('should refresh the Blog and the sitemap when a post is deleted', () => {
    revalidateAfterPostDelete({ doc: { slug: 'gone' } } as DeleteArgs)
    expect(revalidatePath.mock.calls).toEqual([
      ['/blog/gone'],
      ['/blog'],
      ['/sitemap.xml'],
      ['/', 'layout'],
    ])
  })

  it('should register the hooks on the posts collection', () => {
    expect(Posts.hooks?.beforeChange).toContain(setPublishedDate)
    expect(Posts.hooks?.afterChange).toContain(revalidateAfterPostChange)
    expect(Posts.hooks?.afterDelete).toContain(revalidateAfterPostDelete)
  })
})

describe('sitemap with posts (CMS-F04-S08-AC03, S09-AC03)', () => {
  it('should list published posts under /blog next to the pages', async () => {
    getEnv.mockReturnValue({ APP_ENV: 'production', SERVER_URL: 'https://cms.example.com' })
    findPublishedPages.mockResolvedValue([{ slug: 'about', updatedAt: '2026-10-27T00:00:00.000Z' }])
    findPublishedPosts.mockResolvedValue([{ slug: 'news', updatedAt: '2026-11-01T00:00:00.000Z' }])

    expect(await sitemap()).toEqual([
      { url: 'https://cms.example.com/about', lastModified: '2026-10-27T00:00:00.000Z' },
      { url: 'https://cms.example.com/blog/news', lastModified: '2026-11-01T00:00:00.000Z' },
    ])
  })
})
