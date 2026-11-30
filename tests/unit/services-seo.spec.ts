import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findService, findPublishedPage, getSiteSettings } = vi.hoisted(() => ({
  findService: vi.fn(),
  findPublishedPage: vi.fn(),
  getSiteSettings: vi.fn(),
}))

// The lookups and the settings read the database. Their queries are covered by the E2E specs.
vi.mock('@/lib/services', () => ({ findService }))
vi.mock('@/lib/published-pages', () => ({ findPublishedPage }))
vi.mock('@/lib/site-settings', () => ({ getSiteSettings }))
vi.mock('@/lib/env', () => ({ getEnv: () => ({ SERVER_URL: 'https://cms.example.com' }) }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

import { generateMetadata as listMetadata } from '@/app/(frontend)/services/page'
import { generateMetadata as detailMetadata } from '@/app/(frontend)/services/[slug]/page'

const settings = {
  siteName: 'Acme',
  defaultSeoTitle: 'Acme | Builders',
  defaultSeoDescription: 'We build things.',
  defaultSocialImage: { url: '/media/share.png' },
}

beforeEach(() => {
  findService.mockReset()
  findPublishedPage.mockReset()
  getSiteSettings.mockReset()
  getSiteSettings.mockResolvedValue(settings)
})

describe('services page metadata (PUB-F09-S01, S10)', () => {
  it('should use the SEO values of the CMS page with the slug services', async () => {
    findPublishedPage.mockResolvedValue({
      seo: { title: 'Our services', description: 'What we do.' },
    })

    expect(await listMetadata()).toMatchObject({
      title: 'Our services',
      description: 'What we do.',
      alternates: { canonical: 'https://cms.example.com/services' },
      openGraph: { url: 'https://cms.example.com/services' },
    })
  })

  it('should use the Site Settings defaults when there is no CMS page', async () => {
    findPublishedPage.mockResolvedValue(undefined)

    expect(await listMetadata()).toMatchObject({
      title: 'Acme | Builders',
      description: 'We build things.',
    })
  })
})

describe('service detail metadata (PUB-F09-S01, S02, S03)', () => {
  const params = (slug: string) => ({ params: Promise.resolve({ slug }) })

  it('should use the title, the summary and the image of the service', async () => {
    findService.mockResolvedValue({
      title: 'Audit',
      slug: 'audit',
      summary: 'We check the books.',
      image: { id: 1, alt: 'x', url: '/media/audit.png', width: 10, height: 10 },
    })

    expect(await detailMetadata(params('audit'))).toMatchObject({
      title: 'Audit',
      description: 'We check the books.',
      alternates: { canonical: 'https://cms.example.com/services/audit' },
      openGraph: { url: 'https://cms.example.com/services/audit', images: ['/media/audit.png'] },
    })
  })

  it('should use the default social image when the service has no image', async () => {
    findService.mockResolvedValue({ title: 'Audit', slug: 'audit', summary: 'S', image: null })

    expect(await detailMetadata(params('audit'))).toMatchObject({
      openGraph: { images: ['/media/share.png'] },
    })
  })

  it('should return no metadata for an unknown service', async () => {
    findService.mockResolvedValue(undefined)

    expect(await detailMetadata(params('missing'))).toEqual({})
  })
})
