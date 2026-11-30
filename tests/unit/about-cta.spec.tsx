import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findPublishedPage, buildMetadata } = vi.hoisted(() => ({
  findPublishedPage: vi.fn(),
  buildMetadata: vi.fn(),
}))

// The page lookup and the SEO defaults read the database. Their queries are covered by the
// end-to-end specs and by seo-metadata.spec.ts.
vi.mock('@/lib/published-pages', () => ({ findPublishedPage }))
vi.mock('@/lib/seo', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/seo')>()),
  buildMetadata,
}))
vi.mock('@/lib/env', () => ({ getEnv: () => ({ SERVER_URL: 'https://cms.example.com' }) }))
vi.mock('next/navigation', () => ({ notFound: () => undefined }))

import ErrorPage from '@/app/(frontend)/error'
import { generateMetadata } from '@/app/(frontend)/[slug]/page'
import { BlockRenderer } from '@/components/BlockRenderer'
import { MENU_ITEMS } from '@/components/MainMenu'

const cta = (extra: Record<string, unknown> = {}) => ({
  id: 'c',
  blockType: 'cta' as const,
  heading: 'Good work starts with a conversation.',
  text: 'Get to know us.',
  buttonLabel: 'Contact us',
  buttonLink: '/contact',
  ...extra,
})

const renderAbout = (layout: unknown[]) =>
  render(<BlockRenderer blocks={layout as never} about={{ title: 'About' }} />)

beforeEach(() => {
  findPublishedPage.mockReset()
  buildMetadata.mockReset().mockResolvedValue({})
})

describe('About call to action (PUB-F02-S03-AC01, AC03)', () => {
  it('should show the heading, the text and a button that opens the configured destination', () => {
    renderAbout([cta()])

    expect(
      screen.getByRole('heading', { level: 2, name: 'Good work starts with a conversation.' }),
    ).toBeTruthy()
    expect(screen.getByText('Get to know us.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Contact us' }).getAttribute('href')).toBe('/contact')
  })

  it('should draw the call to action as its own band', () => {
    const { container } = renderAbout([cta()])

    expect(container.querySelector('section[data-block-type="cta"]')).toBeTruthy()
  })

  it('should leave the button out when its link is not safe', () => {
    renderAbout([cta({ buttonLink: 'javascript:alert(1)' })])

    expect(screen.queryByRole('link', { name: 'Contact us' })).toBeNull()
    expect(screen.getByText('Get to know us.')).toBeTruthy()
  })

  it('should leave the text out when the block has none', () => {
    renderAbout([cta({ text: null })])

    expect(screen.queryByText('Get to know us.')).toBeNull()
    expect(screen.getByRole('link', { name: 'Contact us' })).toBeTruthy()
  })
})

describe('main navigation (PUB-F02-S03-AC02, AC04)', () => {
  it('should list Home, Services, Blog and Contact with their addresses', () => {
    const byLabel = Object.fromEntries(MENU_ITEMS.map((item) => [item.label, item.href]))

    expect(byLabel).toMatchObject({
      Home: '/',
      Services: '/services',
      Blog: '/blog',
      Contact: '/contact',
    })
  })
})

describe('About metadata (PUB-F02-S05-AC01)', () => {
  it('should use the SEO values of the About page and its own address', async () => {
    findPublishedPage.mockResolvedValue({
      title: 'About',
      seo: { title: 'About us', description: 'Who we are' },
      layout: [],
    })

    await generateMetadata({ params: Promise.resolve({ slug: 'about' }) })

    expect(findPublishedPage).toHaveBeenCalledWith('about')
    expect(buildMetadata).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'About us',
        description: 'Who we are',
        canonicalUrl: 'https://cms.example.com/about',
      }),
    )
  })

  it('should pass empty values so the Site Settings defaults apply', async () => {
    findPublishedPage.mockResolvedValue({ title: 'About', layout: [] })

    await generateMetadata({ params: Promise.resolve({ slug: 'about' }) })

    expect(buildMetadata).toHaveBeenCalledWith(
      expect.objectContaining({ title: undefined, description: undefined }),
    )
  })
})

describe('About error state (PUB-F02-S05-AC03)', () => {
  it('should show a friendly message without the error details', () => {
    render(<ErrorPage error={new Error('secret database detail')} retry={() => {}} />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Something didn’t go as planned.' }),
    ).toBeTruthy()
    expect(screen.queryByText(/secret database detail/)).toBeNull()
  })
})
