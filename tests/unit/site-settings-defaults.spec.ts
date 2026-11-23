import { describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_NAME, getSiteSettings } from '@/lib/site-settings'

const findGlobal = vi.hoisted(() => vi.fn())
vi.mock('payload', () => ({ getPayload: async () => ({ findGlobal }) }))
vi.mock('@/payload.config', () => ({ default: {} }))

const paragraph = (text: string) => ({
  type: 'paragraph',
  children: [{ type: 'text', text }],
})
const lexical = (...children: unknown[]) => ({ root: { type: 'root', children } })

describe('site settings defaults (CMS-F07-S01-AC02, E4)', () => {
  it('should use safe defaults when no record exists', async () => {
    findGlobal.mockResolvedValue({})

    expect(await getSiteSettings()).toEqual({
      siteName: DEFAULT_SITE_NAME,
      logo: null,
      contactEmail: null,
      contactPhone: null,
      footerContent: null,
      socialLinks: [],
      defaultSocialImage: null,
      defaultSeoTitle: null,
      defaultSeoDescription: null,
    })
  })

  it('should use the saved values when they exist', async () => {
    const logo = { id: 1, url: '/media/logo.png', width: 200, height: 50 }
    findGlobal.mockResolvedValue({ siteName: 'Acme', logo })

    expect(await getSiteSettings()).toMatchObject({ siteName: 'Acme', logo })
  })

  it('should return the saved contact details and footer content (S03, S05)', async () => {
    const footerContent = lexical(paragraph('Open 9 to 5'))
    findGlobal.mockResolvedValue({
      siteName: 'Acme',
      contactEmail: ' hi@acme.test ',
      contactPhone: '+84 28 1234',
      footerContent,
    })

    expect(await getSiteSettings()).toMatchObject({
      contactEmail: 'hi@acme.test',
      contactPhone: '+84 28 1234',
      footerContent,
    })
  })

  it.each([
    ['empty', ''],
    ['spaces only', '   '],
    ['missing', undefined],
  ])('should treat %s contact details as not set (S03-AC06)', async (_name, value) => {
    findGlobal.mockResolvedValue({ siteName: 'Acme', contactEmail: value, contactPhone: value })

    expect(await getSiteSettings()).toMatchObject({ contactEmail: null, contactPhone: null })
  })

  it('should treat footer content with only an empty paragraph as not set', async () => {
    findGlobal.mockResolvedValue({ siteName: 'Acme', footerContent: lexical(paragraph('  ')) })

    expect((await getSiteSettings()).footerContent).toBeNull()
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

describe('site settings social links and default SEO (CMS-F07-S04, S06)', () => {
  it('should return the saved links and trimmed default SEO values', async () => {
    const image = { id: 3, url: '/media/share.png', width: 1200, height: 630 }
    findGlobal.mockResolvedValue({
      socialLinks: [{ id: 'a', platform: 'github', url: ' https://github.com/acme ' }],
      defaultSocialImage: image,
      defaultSeoTitle: ' Acme ',
      defaultSeoDescription: ' We build ',
    })

    expect(await getSiteSettings()).toMatchObject({
      socialLinks: [{ platform: 'github', url: 'https://github.com/acme' }],
      defaultSocialImage: image,
      defaultSeoTitle: 'Acme',
      defaultSeoDescription: 'We build',
    })
  })

  it('should skip a link that is not safe to show', async () => {
    findGlobal.mockResolvedValue({
      socialLinks: [{ id: 'a', platform: 'other', url: 'javascript:alert(1)' }],
    })

    expect((await getSiteSettings()).socialLinks).toEqual([])
  })

  it('should treat a default social image with no file as no image', async () => {
    findGlobal.mockResolvedValue({ defaultSocialImage: { id: 3, url: null } })

    expect((await getSiteSettings()).defaultSocialImage).toBeNull()
  })

  it('should treat blank default SEO values as empty', async () => {
    findGlobal.mockResolvedValue({ defaultSeoTitle: '   ', defaultSeoDescription: '' })

    expect(await getSiteSettings()).toMatchObject({
      defaultSeoTitle: null,
      defaultSeoDescription: null,
    })
  })
})
