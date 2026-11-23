import { describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_NAME, getSiteSettings } from '@/lib/site-settings'

const findGlobal = vi.hoisted(() => vi.fn())
vi.mock('payload', () => ({ getPayload: async () => ({ findGlobal }) }))
vi.mock('@/payload.config', () => ({ default: {} }))

describe('site settings defaults (CMS-F07-S01-AC02, E4)', () => {
  it('should use safe defaults when no record exists', async () => {
    findGlobal.mockResolvedValue({})

    expect(await getSiteSettings()).toEqual({ siteName: DEFAULT_SITE_NAME, logo: null })
  })

  it('should use the saved values when they exist', async () => {
    const logo = { id: 1, url: '/media/logo.png', width: 200, height: 50 }
    findGlobal.mockResolvedValue({ siteName: 'Acme', logo })

    expect(await getSiteSettings()).toEqual({ siteName: 'Acme', logo })
  })

  it('should treat a logo with no usable file as no logo (S02-AC04)', async () => {
    findGlobal.mockResolvedValue({ siteName: 'Acme', logo: { id: 1, url: null } })

    expect((await getSiteSettings()).logo).toBeNull()
  })

  it('should ignore a logo that was not loaded as a document', async () => {
    findGlobal.mockResolvedValue({ siteName: 'Acme', logo: 5 })

    expect((await getSiteSettings()).logo).toBeNull()
  })
})
