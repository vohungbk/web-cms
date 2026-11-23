import { beforeEach, describe, expect, it, vi } from 'vitest'

import { buildMetadata } from '@/lib/seo'

const getSiteSettings = vi.hoisted(() => vi.fn())
vi.mock('@/lib/site-settings', () => ({ getSiteSettings }))

const base = {
  siteName: 'Acme',
  defaultSeoTitle: null,
  defaultSeoDescription: null,
  defaultSocialImage: null,
}

beforeEach(() => getSiteSettings.mockReset())

describe('metadata with Site Settings defaults (CMS-F07-S06-AC04, S08-AC04)', () => {
  it('should use the saved default title, description and image when a page has none', async () => {
    getSiteSettings.mockResolvedValue({
      ...base,
      defaultSeoTitle: 'Acme | Builders',
      defaultSeoDescription: 'We build things.',
      defaultSocialImage: { url: '/media/share.png' },
    })

    expect(await buildMetadata()).toMatchObject({
      title: 'Acme | Builders',
      description: 'We build things.',
      openGraph: { images: ['/media/share.png'] },
    })
  })

  it('should prefer the value of the page when it has one', async () => {
    getSiteSettings.mockResolvedValue({
      ...base,
      defaultSeoTitle: 'Default',
      defaultSeoDescription: 'D',
    })

    expect(await buildMetadata({ title: 'About us', description: '' })).toMatchObject({
      title: 'About us',
      description: 'D',
    })
  })

  it('should fall back to the site name when no default title is saved', async () => {
    getSiteSettings.mockResolvedValue(base)

    const metadata = await buildMetadata({ title: '   ' })

    expect(metadata.title).toBe('Acme')
    expect(metadata.description).toBeUndefined()
    expect(metadata.openGraph).toMatchObject({ images: undefined })
  })
})
