import { beforeEach, describe, expect, it, vi } from 'vitest'

const { find } = vi.hoisted(() => ({ find: vi.fn() }))

vi.mock('payload', () => ({ getPayload: async () => ({ find }) }))
vi.mock('@/payload.config', () => ({ default: {} }))

import { findAllServices, findFeaturedServices } from '@/lib/services'

const media = { id: 1, url: '/media/a.png', width: 10, height: 10 }

beforeEach(() => {
  find.mockReset()
})

describe('public service lookup (CMS-F05-S04, S05, S06)', () => {
  it('should sort by sort order, then title, then id (S04-AC03, AC04)', async () => {
    find.mockResolvedValue({ docs: [] })

    await findAllServices()

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'services',
        sort: ['sortOrder', 'title', 'id'],
        pagination: false,
        // depth 1 loads the file of the image (S06-AC01).
        depth: 1,
      }),
    )
  })

  it('should not filter the list of all services (S04-AC03)', async () => {
    find.mockResolvedValue({ docs: [] })

    await findAllServices()

    expect(find.mock.calls[0][0]).not.toHaveProperty('where')
  })

  it('should ask for featured services only, in the same order (S05-AC02)', async () => {
    find.mockResolvedValue({ docs: [] })

    await findFeaturedServices()

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { isFeatured: { equals: true } },
        sort: ['sortOrder', 'title', 'id'],
      }),
    )
  })

  it('should return an empty list when no service is featured (S05-AC03)', async () => {
    find.mockResolvedValue({ docs: [] })

    expect(await findFeaturedServices()).toEqual([])
  })

  it('should keep a usable image and drop an unusable one (S06-AC02, AC03)', async () => {
    find.mockResolvedValue({
      docs: [
        { id: 1, title: 'With image', image: media },
        { id: 2, title: 'File not loaded', image: 7 },
        { id: 3, title: 'No image', image: null },
        { id: 4, title: 'No size', image: { id: 2, url: '/media/b.png' } },
      ],
    })

    const services = await findAllServices()

    expect(services.map((s) => s.image)).toEqual([media, null, null, null])
  })
})
