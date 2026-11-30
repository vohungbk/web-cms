import { beforeEach, describe, expect, it, vi } from 'vitest'

const { find } = vi.hoisted(() => ({ find: vi.fn() }))

vi.mock('payload', () => ({ getPayload: async () => ({ find }) }))
vi.mock('@/payload.config', () => ({ default: {} }))
// These tests read as a visitor. Previewing is covered by draft-preview.spec.ts.
vi.mock('@/lib/preview', () => ({ isPreviewing: async () => false }))

import { findPublishedPage, findPublishedPages } from '@/lib/published-pages'

beforeEach(() => {
  find.mockReset()
})

describe('public page lookup (CMS-F02-S08)', () => {
  it('should ask for published pages only and never for drafts (AC01, AC02)', async () => {
    find.mockResolvedValue({ docs: [] })

    await findPublishedPages()

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'pages',
        draft: false,
        where: { _status: { equals: 'published' } },
      }),
    )
  })

  it('should filter by the slug and the published state together (AC01, AC03)', async () => {
    find.mockResolvedValue({ docs: [{ title: 'About' }] })

    const page = await findPublishedPage('about')

    expect(page).toEqual({ title: 'About' })
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        draft: false,
        where: { _status: { equals: 'published' }, slug: { equals: 'about' } },
      }),
    )
  })

  it('should load the SEO image file with the page (CMS-F08-S09-AC01)', async () => {
    find.mockResolvedValue({ docs: [] })

    await findPublishedPage('about')

    expect(find).toHaveBeenCalledWith(expect.objectContaining({ depth: 1 }))
  })

  it('should return nothing when the page is a draft or was unpublished (AC02, AC03)', async () => {
    find.mockResolvedValue({ docs: [] })

    expect(await findPublishedPage('hidden')).toBeUndefined()
  })

  it('should return the pages the query finds', async () => {
    find.mockResolvedValue({ docs: [{ slug: 'a' }, { slug: 'b' }] })

    expect(await findPublishedPages()).toEqual([{ slug: 'a' }, { slug: 'b' }])
  })
})
