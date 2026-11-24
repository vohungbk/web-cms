import { beforeEach, describe, expect, it, vi } from 'vitest'

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }))
const { findPublishedPages } = vi.hoisted(() => ({ findPublishedPages: vi.fn() }))
const { findPublishedPosts } = vi.hoisted(() => ({ findPublishedPosts: vi.fn() }))
const { getEnv } = vi.hoisted(() => ({ getEnv: vi.fn() }))

vi.mock('next/cache', () => ({ revalidatePath }))
vi.mock('@/lib/published-pages', () => ({ findPublishedPages }))
vi.mock('@/lib/published-posts', () => ({ findPublishedPosts }))
vi.mock('@/lib/env', () => ({ getEnv }))

import sitemap from '@/app/sitemap'
import { Pages } from '@/collections/Pages'
import {
  revalidateAfterChange,
  revalidateAfterDelete,
  revalidatePaths,
} from '@/hooks/revalidate-page'

type Args = Parameters<typeof revalidateAfterChange>[0]

beforeEach(() => {
  revalidatePath.mockReset()
  findPublishedPages.mockReset()
  findPublishedPosts.mockReset().mockResolvedValue([])
  getEnv.mockReset()
})

describe('revalidate hooks (CMS-F02-S05-AC06)', () => {
  it('should refresh the page and the sitemap when a page changes', () => {
    revalidateAfterChange({
      doc: { slug: 'about', _status: 'published' },
      previousDoc: { slug: 'about', _status: 'published' },
    } as Args)
    expect(revalidatePath.mock.calls).toEqual([['/about'], ['/sitemap.xml']])
  })

  it('should refresh the site root when the Home page changes (PUB-F01 R7)', () => {
    revalidateAfterChange({
      doc: { slug: 'home', _status: 'published' },
      previousDoc: { slug: 'home', _status: 'published' },
    } as Args)
    expect(revalidatePath.mock.calls).toEqual([['/'], ['/sitemap.xml']])
  })

  it('should refresh the old and the new slug when the slug changes', () => {
    revalidateAfterChange({
      doc: { slug: 'new', _status: 'published' },
      previousDoc: { slug: 'old', _status: 'published' },
    } as Args)
    expect(revalidatePath.mock.calls.map(([path]) => path)).toEqual([
      '/new',
      '/old',
      '/sitemap.xml',
    ])
  })

  it('should refresh the page and the sitemap when a page is unpublished (CMS-F02-S06-AC04)', () => {
    revalidateAfterChange({
      doc: { slug: 'about', _status: 'draft' },
      previousDoc: { slug: 'about', _status: 'published' },
    } as Args)
    expect(revalidatePath.mock.calls).toEqual([['/about'], ['/sitemap.xml']])
  })

  it('should refresh the old slug when a page is renamed and unpublished (CMS-F02-S06-AC04)', () => {
    revalidateAfterChange({
      doc: { slug: 'new', _status: 'draft' },
      previousDoc: { slug: 'old', _status: 'published' },
    } as Args)
    expect(revalidatePath.mock.calls.map(([path]) => path)).toEqual([
      '/new',
      '/old',
      '/sitemap.xml',
    ])
  })

  it('should not refresh when a page that was never published is saved as a draft', () => {
    revalidateAfterChange({
      doc: { slug: 'about', _status: 'draft' },
      previousDoc: { slug: 'about', _status: 'draft' },
    } as Args)
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('should refresh the page and the sitemap when a page is deleted', () => {
    revalidateAfterDelete({ doc: { slug: 'gone' } } as Parameters<typeof revalidateAfterDelete>[0])
    expect(revalidatePath.mock.calls).toEqual([['/gone'], ['/sitemap.xml']])
  })

  it('should not throw outside a Next.js request', () => {
    revalidatePath.mockImplementation(() => {
      throw new Error('Invariant: static generation store missing')
    })
    expect(() => revalidatePaths('about')).not.toThrow()
  })

  it('should register both hooks on the pages collection', () => {
    expect(Pages.hooks?.afterChange).toContain(revalidateAfterChange)
    expect(Pages.hooks?.afterDelete).toContain(revalidateAfterDelete)
  })
})

describe('sitemap (CMS-F02-S05-AC03)', () => {
  it('should list the published pages under the site address', async () => {
    getEnv.mockReturnValue({ APP_ENV: 'production', SERVER_URL: 'https://cms.example.com' })
    findPublishedPages.mockResolvedValue([{ slug: 'about', updatedAt: '2026-10-27T00:00:00.000Z' }])

    expect(await sitemap()).toEqual([
      { url: 'https://cms.example.com/about', lastModified: '2026-10-27T00:00:00.000Z' },
    ])
  })

  it('should list the Home page at the site root, not at /home (PUB-F01 R7)', async () => {
    getEnv.mockReturnValue({ APP_ENV: 'production', SERVER_URL: 'https://cms.example.com' })
    findPublishedPages.mockResolvedValue([{ slug: 'home', updatedAt: '2026-10-27T00:00:00.000Z' }])

    expect((await sitemap())[0].url).toBe('https://cms.example.com/')
  })

  it('should fall back to the local address when SERVER_URL is not set', async () => {
    getEnv.mockReturnValue({ APP_ENV: 'local' })
    findPublishedPages.mockResolvedValue([{ slug: 'about', updatedAt: '2026-10-27T00:00:00.000Z' }])

    expect((await sitemap())[0].url).toBe('http://localhost:3000/about')
  })

  it('should return an empty sitemap when nothing is published', async () => {
    getEnv.mockReturnValue({ APP_ENV: 'local' })
    findPublishedPages.mockResolvedValue([])

    expect(await sitemap()).toEqual([])
  })

  it('should fail when SERVER_URL is missing outside local runs', async () => {
    getEnv.mockReturnValue({ APP_ENV: 'production' })
    findPublishedPages.mockResolvedValue([])

    await expect(sitemap()).rejects.toThrow('SERVER_URL')
  })
})
