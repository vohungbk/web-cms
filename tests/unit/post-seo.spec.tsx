import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findPublishedPost, getSiteSettings } = vi.hoisted(() => ({
  findPublishedPost: vi.fn(),
  getSiteSettings: vi.fn(),
}))

// The lookup and the settings read the database. Their queries are covered by the E2E specs.
vi.mock('@/lib/published-posts', () => ({ findPublishedPost }))
vi.mock('@/lib/site-settings', () => ({ getSiteSettings }))
vi.mock('@/lib/env', () => ({ getEnv: () => ({ SERVER_URL: 'https://cms.example.com' }) }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

import PostPage, { generateMetadata } from '@/app/(frontend)/blog/[slug]/page'
import ErrorPage from '@/app/(frontend)/error'
import { PageLoading } from '@/components/PageLoading'
import { postSeo } from '@/lib/seo'

const params = (slug: string) => ({ params: Promise.resolve({ slug }) })
const photo = (url: string) => ({ id: 1, alt: 'A photo', url, width: 100, height: 80 })

const post = (extra: Record<string, unknown> = {}) => ({
  id: 1,
  title: 'A clearer plan',
  slug: 'a-clearer-plan',
  excerpt: 'How a clear plan helps.',
  publishedAt: '2026-10-21T00:00:00.000Z',
  author: null,
  content: null,
  featuredImage: null,
  seo: null,
  ...extra,
})

beforeEach(() => {
  findPublishedPost.mockReset()
  getSiteSettings.mockReset()
  getSiteSettings.mockResolvedValue({
    siteName: 'Acme',
    defaultSeoTitle: null,
    defaultSeoDescription: null,
    defaultSocialImage: null,
  })
})

describe('post SEO values (PUB-F05-S07-AC01, AC03)', () => {
  it('should fall back to the title and the excerpt of the post when the SEO values are blank', () => {
    const seo = postSeo(post({ seo: { title: '  ', description: '' } }))

    expect(seo).toMatchObject({ title: 'A clearer plan', description: 'How a clear plan helps.' })
  })

  it('should fall back to the featured image when the SEO image has no file', () => {
    const featured = photo('/media/featured.png')

    const seo = postSeo(
      post({ seo: { image: { id: 2, alt: 'x', url: null } }, featuredImage: featured }),
    )

    expect(seo.image).toBe(featured)
  })
})

describe('post page metadata (PUB-F05-S07-AC01, AC02, AC03)', () => {
  it('should render the SEO title and description and the Open Graph data of the post', async () => {
    findPublishedPost.mockResolvedValue(
      post({ seo: { title: 'Plan better', description: 'Short and clear.' } }),
    )

    const metadata = await generateMetadata(params('a-clearer-plan'))

    expect(metadata).toMatchObject({
      title: 'Plan better',
      description: 'Short and clear.',
      openGraph: { title: 'Plan better', description: 'Short and clear.' },
    })
  })

  it('should use the public address of the post as the canonical and Open Graph URL (PUB-F09-S03-AC03)', async () => {
    findPublishedPost.mockResolvedValue(post())

    const metadata = await generateMetadata(params('a-clearer-plan'))

    expect(metadata.alternates).toEqual({
      canonical: 'https://cms.example.com/blog/a-clearer-plan',
    })
    expect(metadata.openGraph).toMatchObject({ url: 'https://cms.example.com/blog/a-clearer-plan' })
  })

  it('should use the canonical URL typed by the administrator (PUB-F09-S03-AC02)', async () => {
    findPublishedPost.mockResolvedValue(
      post({ seo: { canonicalUrl: 'https://example.com/original' } }),
    )

    const metadata = await generateMetadata(params('a-clearer-plan'))

    expect(metadata.alternates).toEqual({ canonical: 'https://example.com/original' })
  })

  it('should use the SEO image of the post as the Open Graph image', async () => {
    findPublishedPost.mockResolvedValue(post({ seo: { image: photo('/media/seo.png') } }))

    const metadata = await generateMetadata(params('a-clearer-plan'))

    expect(metadata.openGraph).toMatchObject({ images: ['/media/seo.png'] })
  })

  it('should use the title, the excerpt and the featured image when no SEO value is set', async () => {
    findPublishedPost.mockResolvedValue(post({ featuredImage: photo('/media/featured.png') }))

    const metadata = await generateMetadata(params('a-clearer-plan'))

    expect(metadata).toMatchObject({
      title: 'A clearer plan',
      description: 'How a clear plan helps.',
      openGraph: { images: ['/media/featured.png'] },
    })
  })

  it('should use the Site Settings default image when the post has no image', async () => {
    getSiteSettings.mockResolvedValue({
      siteName: 'Acme',
      defaultSeoTitle: null,
      defaultSeoDescription: null,
      defaultSocialImage: { url: '/media/share.png' },
    })
    findPublishedPost.mockResolvedValue(post())

    const metadata = await generateMetadata(params('a-clearer-plan'))

    expect(metadata.openGraph).toMatchObject({ images: ['/media/share.png'] })
  })

  it('should return no metadata for an unknown post', async () => {
    findPublishedPost.mockResolvedValue(undefined)

    expect(await generateMetadata(params('missing'))).toEqual({})
  })
})

describe('post page states (PUB-F05-S10)', () => {
  it('should show the loading placeholder while the post loads (AC01)', async () => {
    findPublishedPost.mockResolvedValue(post())

    const main = (await PostPage(params('a-clearer-plan'))) as {
      props: { children: { props: { fallback: { type: unknown } } } }
    }

    expect(main.props.children.props.fallback.type).toBe(PageLoading)
  })

  it('should show the not-found page for an unknown post (AC02)', async () => {
    findPublishedPost.mockResolvedValue(undefined)

    await expect(PostPage(params('missing'))).rejects.toThrow('NEXT_NOT_FOUND')
  })

  it('should let a lookup error reach the friendly error page (AC03)', async () => {
    findPublishedPost.mockRejectedValue(new Error('connection string leaked'))

    await expect(PostPage(params('a-clearer-plan'))).rejects.toThrow('connection string leaked')

    render(<ErrorPage error={new Error('connection string leaked')} retry={() => {}} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Something didn’t go as planned.',
    )
    expect(document.body.textContent).not.toContain('connection string leaked')
  })

  it('should show the post in the Success state once it has loaded (AC04)', async () => {
    findPublishedPost.mockResolvedValue(post())

    render(await PostPage(params('a-clearer-plan')))

    expect(screen.getByRole('heading', { level: 1, name: 'A clearer plan' })).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
  })
})
