import { beforeEach, describe, expect, it, vi } from 'vitest'

import { buildMetadata, resolveCanonical, serviceSeo } from '@/lib/seo'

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

describe('SEO image (CMS-F08-S06-AC02, S09-AC01)', () => {
  const withDefault = { ...base, defaultSocialImage: { url: '/media/share.png' } }

  it('should use the SEO image of the page when it has one', async () => {
    getSiteSettings.mockResolvedValue(withDefault)
    const image = { url: '/media/page.png', width: 1200, height: 630 } as never

    expect((await buildMetadata({ image })).openGraph).toMatchObject({
      images: ['/media/page.png'],
    })
  })

  it.each([
    ['was deleted', null],
    ['has no file', { url: null }],
    ['was not loaded', 7],
  ])('should use the default social image when the SEO image %s', async (_case, image) => {
    getSiteSettings.mockResolvedValue(withDefault)

    expect((await buildMetadata({ image: image as never })).openGraph).toMatchObject({
      images: ['/media/share.png'],
    })
  })

  it('should send no image when neither the page nor the settings have one', async () => {
    getSiteSettings.mockResolvedValue(base)

    expect((await buildMetadata({ image: null })).openGraph).toMatchObject({ images: undefined })
  })
})

describe('canonical URL (CMS-F08-S07-AC04)', () => {
  it('should use the canonical URL of the page when it has one', async () => {
    getSiteSettings.mockResolvedValue(base)

    const metadata = await buildMetadata({ canonicalUrl: ' https://example.com/a ' })

    expect(metadata.alternates).toEqual({ canonical: 'https://example.com/a' })
  })

  it('should send no canonical when the value is empty', async () => {
    getSiteSettings.mockResolvedValue(base)

    expect((await buildMetadata({ canonicalUrl: '  ' })).alternates).toBeUndefined()
  })

  it('should resolve to the own public URL when the page has none', () => {
    expect(resolveCanonical('', '/about', 'https://cms.example.com')).toBe(
      'https://cms.example.com/about',
    )
  })

  it('should keep the canonical of the page over the own public URL', () => {
    expect(resolveCanonical('https://other.com/x', '/about', 'https://cms.example.com')).toBe(
      'https://other.com/x',
    )
  })

  it('should resolve to nothing when the page has none and the site address is not set', () => {
    expect(resolveCanonical(null, '/about', undefined)).toBeUndefined()
  })
})

describe('page SEO values (CMS-F08-S04-AC05, S05-AC05)', () => {
  it('should use the SEO title and description of the page', async () => {
    getSiteSettings.mockResolvedValue({ ...base, defaultSeoTitle: 'Default' })

    expect(await buildMetadata({ title: 'Our work', description: 'See it.' })).toMatchObject({
      title: 'Our work',
      description: 'See it.',
    })
  })
})

describe('Open Graph URL (PUB-F09-S02-AC01)', () => {
  it('should set the Open Graph URL to the canonical URL of the page', async () => {
    getSiteSettings.mockResolvedValue(base)

    const metadata = await buildMetadata({
      title: 'About',
      canonicalUrl: 'https://cms.example.com/about',
    })

    expect(metadata.openGraph).toMatchObject({ url: 'https://cms.example.com/about' })
  })

  it('should send no Open Graph URL when the page has no canonical URL', async () => {
    getSiteSettings.mockResolvedValue(base)

    expect((await buildMetadata({ title: 'About' })).openGraph).toMatchObject({ url: undefined })
  })
})

describe('service SEO values (PUB-F09-S01, S03)', () => {
  const service = { title: 'Audit', slug: 'audit', summary: 'We check the books.' }

  it('should use the title, the summary and the image of the service', () => {
    const image = {
      id: 1,
      alt: 'x',
      url: '/media/audit.png',
      width: 10,
      height: 10,
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    }

    expect(serviceSeo({ ...service, image }, 'https://cms.example.com')).toEqual({
      title: 'Audit',
      description: 'We check the books.',
      image,
      canonicalUrl: 'https://cms.example.com/services/audit',
    })
  })

  it('should leave the canonical URL out when the site address is not set', () => {
    expect(serviceSeo(service).canonicalUrl).toBeUndefined()
  })
})
