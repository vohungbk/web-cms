import type { Payload } from 'payload'
import { describe, expect, it, vi } from 'vitest'

import { purgeExpiredSubmissions } from '@/lib/contact-retention'

describe('contact submission retention (CMS-F09-S03-AC03)', () => {
  const now = new Date('2026-11-25T10:00:00.000Z')

  it('should delete only the submissions created before the same moment 12 months ago', async () => {
    const remove = vi.fn()

    await purgeExpiredSubmissions({ delete: remove } as unknown as Payload, now)

    // A submission of exactly 12 months is not before the limit, so it stays.
    expect(remove).toHaveBeenCalledTimes(1)
    expect(remove).toHaveBeenCalledWith({
      collection: 'contactSubmissions',
      where: { createdAt: { less_than: '2025-11-25T10:00:00.000Z' } },
    })
  })

  it('should count 12 months across a year change', async () => {
    const remove = vi.fn()

    await purgeExpiredSubmissions(
      { delete: remove } as unknown as Payload,
      new Date('2026-01-15T00:00:00.000Z'),
    )

    expect(remove.mock.calls[0][0].where.createdAt.less_than).toBe('2025-01-15T00:00:00.000Z')
  })
})
