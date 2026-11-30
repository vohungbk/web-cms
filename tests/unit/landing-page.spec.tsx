import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findPublishedPage } = vi.hoisted(() => ({ findPublishedPage: vi.fn() }))

// The data helpers read the database. Their queries are covered by the end-to-end specs.
// The sections of the site do not matter here: none is switched off.
vi.mock('@/lib/site-settings', () => ({ getSiteSettings: vi.fn().mockResolvedValue({}) }))
vi.mock('@/lib/published-pages', () => ({ findPublishedPage }))
vi.mock('@/lib/services', () => ({ findAllServices: vi.fn(), findFeaturedServices: vi.fn() }))
vi.mock('@/lib/seo', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/seo')>()),
  buildMetadata: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/lib/env', () => ({ getEnv: () => ({ SERVER_URL: 'https://cms.example.com' }) }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

import PublicPage from '@/app/(frontend)/[slug]/page'
import { BlockRenderer } from '@/components/BlockRenderer'
import { LandingServices } from '@/components/LandingSections'
import { PageLoading } from '@/components/PageLoading'
import { LANDING_SLUG } from '@/lib/landing'
import { findAllServices, findFeaturedServices } from '@/lib/services'

const media = (alt: string) =>
  ({
    id: 1,
    alt,
    url: '/media/a.png',
    width: 100,
    height: 80,
    updatedAt: '',
    createdAt: '',
  }) as never

const hero = {
  id: 'h',
  blockType: 'hero' as const,
  heading: 'Your next chapter',
  buttonLabel: 'Contact us',
  buttonLink: '/contact',
}
const support = (image: unknown = media('Support photo')) => ({
  id: 'i',
  blockType: 'imageWithText' as const,
  image: image as never,
  heading: 'A partner who listens',
  text: 'Support text',
  imagePosition: 'left' as const,
})
const cta = {
  id: 'c',
  blockType: 'cta' as const,
  heading: 'One conversation',
  buttonLabel: 'Contact us today',
  buttonLink: 'https://example.com/offer',
}
const servicesBlock = (heading?: string) => ({
  id: 's',
  blockType: 'servicesList' as const,
  mode: 'all' as const,
  heading,
})
const service = (id: number, title: string) => ({
  id,
  title,
  slug: title.toLowerCase(),
  summary: `${title} summary`,
  image: null,
  isFeatured: false,
  updatedAt: '',
  createdAt: '',
})

const renderLanding = (layout: unknown[]) =>
  render(<BlockRenderer blocks={layout as never} landing={{ title: 'Spring offer' }} />)

beforeEach(() => {
  findPublishedPage.mockReset()
  vi.mocked(findAllServices).mockReset().mockResolvedValue([])
  vi.mocked(findFeaturedServices).mockReset().mockResolvedValue([])
})

describe('Landing page blocks (PUB-F07-S01)', () => {
  it('should show the blocks in the CMS order (AC01)', () => {
    const { container } = renderLanding([hero, support(), cta])

    const types = [...container.querySelectorAll('section')].map((s) => s.dataset.blockType)

    expect(types).toEqual(['hero', 'imageWithText', 'cta'])
  })

  it('should open the configured destination from the Call to action (AC02)', () => {
    renderLanding([hero, support(), cta])

    expect(screen.getByRole('link', { name: 'Contact us today' }).getAttribute('href')).toBe(
      'https://example.com/offer',
    )
    expect(screen.getByRole('link', { name: 'Contact us' }).getAttribute('href')).toBe('/contact')
  })

  it('should leave out a button whose link is not safe', () => {
    renderLanding([{ ...hero, buttonLink: 'javascript:alert(1)' }])

    expect(screen.queryByRole('link', { name: 'Contact us' })).toBeNull()
  })

  it('should make the Hero heading the only h1 (AC04)', () => {
    renderLanding([hero, support(), cta])

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Your next chapter' })).toBeTruthy()
  })

  it('should keep the text when the support image was deleted', () => {
    const { container } = renderLanding([hero, support(null)])

    expect(container.querySelector('section[data-block-type="imageWithText"] img')).toBeNull()
    expect(screen.getByText('Support text')).toBeTruthy()
  })
})

describe('Landing page without blocks (PUB-F07-S04-AC01)', () => {
  it('should show an empty shell with the page title as the h1 and no error', () => {
    const { container } = renderLanding([])

    expect(screen.getByRole('heading', { level: 1, name: 'Spring offer' })).toBeTruthy()
    expect(container.querySelectorAll('section')).toHaveLength(1)
  })
})

describe('Landing services rows', () => {
  it('should show one row per service with a link to its page', async () => {
    vi.mocked(findAllServices).mockResolvedValue([service(1, 'Alpha'), service(2, 'Beta')] as never)

    const { container } = render(await LandingServices({ block: servicesBlock('How we help') }))

    expect(container.querySelectorAll('[data-testid="services-list-item"]')).toHaveLength(2)
    expect(screen.getByRole('heading', { level: 2, name: 'How we help' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 3, name: 'Alpha' })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Learn more: Beta/ }).getAttribute('href')).toBe(
      '/services/beta',
    )
  })

  it('should draw nothing when there are no services', async () => {
    const { container } = render(await LandingServices({ block: servicesBlock('How we help') }))

    expect(container.innerHTML).toBe('')
  })
})

describe('Landing page route (PUB-F07-S02, S05)', () => {
  it('should read the published page with the slug landing and open it (S02-AC01)', async () => {
    findPublishedPage.mockResolvedValue({ title: 'Spring offer', layout: [hero] })

    render(await PublicPage({ params: Promise.resolve({ slug: LANDING_SLUG }) }))

    expect(findPublishedPage).toHaveBeenCalledWith('landing')
    expect(screen.getByRole('heading', { level: 1, name: 'Your next chapter' })).toBeTruthy()
  })

  it('should show not found when the page is unpublished or missing (S02-AC02, AC03, AC04)', async () => {
    findPublishedPage.mockResolvedValue(undefined)

    await expect(PublicPage({ params: Promise.resolve({ slug: LANDING_SLUG }) })).rejects.toThrow(
      'NEXT_NOT_FOUND',
    )
  })

  it('should show the loading placeholder while the blocks load (S05-AC01)', async () => {
    findPublishedPage.mockResolvedValue({ title: 'Spring offer', layout: [] })

    const main = (await PublicPage({ params: Promise.resolve({ slug: LANDING_SLUG }) })) as {
      props: { children: { props: { fallback: { type: unknown } } } }
    }

    expect(main.props.children.props.fallback.type).toBe(PageLoading)
  })
})
