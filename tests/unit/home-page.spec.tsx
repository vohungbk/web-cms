import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findPublishedPage, buildMetadata } = vi.hoisted(() => ({
  findPublishedPage: vi.fn(),
  buildMetadata: vi.fn(),
}))

// The page lookup and the SEO defaults read the database. Their queries are covered by the
// end-to-end specs.
// The sections of the site do not matter here: none is switched off.
vi.mock('@/lib/site-settings', () => ({ getSiteSettings: vi.fn().mockResolvedValue({}) }))
vi.mock('@/lib/published-pages', () => ({ findPublishedPage }))
vi.mock('@/lib/seo', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/seo')>()),
  buildMetadata,
}))
vi.mock('@/lib/env', () => ({ getEnv: () => ({ SERVER_URL: 'https://cms.example.com' }) }))

import HomePage, { generateMetadata } from '@/app/(frontend)/page'
import { HomeFallback } from '@/components/HomeFallback'
import { PageLoading } from '@/components/PageLoading'
import { HOME_SLUG, publicPath } from '@/lib/home'

beforeEach(() => {
  findPublishedPage.mockReset()
  buildMetadata.mockReset().mockResolvedValue({})
})

describe('home page (PUB-F01-S01-AC01, AC02)', () => {
  it('should read the published page with the slug home', async () => {
    findPublishedPage.mockResolvedValue({ title: 'Home', layout: [] })

    await HomePage()

    expect(findPublishedPage).toHaveBeenCalledWith(HOME_SLUG)
    expect(HOME_SLUG).toBe('home')
  })

  it('should show the hero heading from the CMS as the only h1', async () => {
    findPublishedPage.mockResolvedValue({
      title: 'Home',
      layout: [{ id: '1', blockType: 'hero', heading: 'Clear thinking' }],
    })

    render(await HomePage())

    expect(screen.getByRole('heading', { level: 1, name: 'Clear thinking' })).toBeTruthy()
    expect(screen.queryByText('Home')).toBeNull()
  })

  it('should show the safe fallback when the Home page is missing or not published (E3)', async () => {
    findPublishedPage.mockResolvedValue(undefined)

    render(await HomePage())

    expect(screen.getByRole('heading', { level: 1, name: 'Web CMS' })).toBeTruthy()
  })
})

describe('home page loading state (PUB-F01-S10-AC01)', () => {
  it('should show the loading placeholder while the blocks load', async () => {
    findPublishedPage.mockResolvedValue({ title: 'Home', layout: [] })

    const main = (await HomePage()) as { props: { children: { props: { fallback: unknown } } } }

    expect((main.props.children.props.fallback as { type: unknown }).type).toBe(PageLoading)
  })
})

describe('home page fallback', () => {
  it('should render the main heading', () => {
    render(<HomeFallback />)
    expect(screen.getByRole('heading', { level: 1, name: 'Web CMS' })).toBeTruthy()
  })

  it('should link to the admin path', () => {
    render(<HomeFallback />)
    const link = screen.getByRole('link', { name: 'Go to admin' })
    expect(link.getAttribute('href')).toBe('/admin')
  })
})

describe('home page address (PUB-F01 R7)', () => {
  it('should be served at the site root and other pages under their slug', () => {
    expect(publicPath('home')).toBe('/')
    expect(publicPath('about')).toBe('/about')
  })

  it('should use the site root as the canonical address when the page sets none', async () => {
    findPublishedPage.mockResolvedValue({ seo: {} })

    await generateMetadata()

    expect(buildMetadata).toHaveBeenCalledWith(
      expect.objectContaining({ canonicalUrl: 'https://cms.example.com/' }),
    )
  })

  it('should keep a canonical address typed by the administrator', async () => {
    findPublishedPage.mockResolvedValue({ seo: { canonicalUrl: 'https://example.org/start' } })

    await generateMetadata()

    expect(buildMetadata).toHaveBeenCalledWith(
      expect.objectContaining({ canonicalUrl: 'https://example.org/start' }),
    )
  })
})

describe('home page refresh (CMS-F07-S08-AC05)', () => {
  it('should be rebuilt at least every 60 seconds', async () => {
    const page = await import('@/app/(frontend)/page')

    expect(page.revalidate).toBe(60)
  })
})
