import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findPublishedPage } = vi.hoisted(() => ({ findPublishedPage: vi.fn() }))

// The data helpers read the database. Their queries are covered by the end-to-end specs.
// The sections of the site do not matter here: none is switched off.
vi.mock('@/lib/site-settings', () => ({ getSiteSettings: vi.fn().mockResolvedValue({}) }))
vi.mock('@/lib/published-pages', () => ({ findPublishedPage }))
vi.mock('@/lib/services', () => ({ findAllServices: vi.fn(), findFeaturedServices: vi.fn() }))

import ServicesPage from '@/app/(frontend)/services/page'
import { BlockRenderer } from '@/components/BlockRenderer'
import { NO_SERVICES_MESSAGE, ServicesCatalogue } from '@/components/ServicesCatalogue'
import { findAllServices } from '@/lib/services'
import { RESERVED_SLUGS, validateSlugFormat } from '@/lib/validation/page'

const service = (id: number, title: string, image: unknown = null) => ({
  id,
  title,
  slug: title.toLowerCase(),
  summary: `${title} summary`,
  image: image as never,
  isFeatured: false,
  updatedAt: '',
  createdAt: '',
})
const photo = { id: 1, alt: 'Compass', url: '/media/a.png', width: 100, height: 80 }

const hero = { id: 'h', blockType: 'hero' as const, heading: 'Expertise', subheading: 'Intro text' }
const cta = {
  id: 'c',
  blockType: 'cta' as const,
  heading: 'Not sure where to start?',
  buttonLabel: 'Contact us',
  buttonLink: '/contact',
}
const listBlock = { id: 'l', blockType: 'servicesList' as const, mode: 'all' as const }

const renderServices = (layout: unknown[], title = 'Services') =>
  render(
    <BlockRenderer
      blocks={layout as never}
      services={{ title, catalogue: <section data-testid="catalogue" /> }}
    />,
  )

beforeEach(() => {
  vi.mocked(findAllServices).mockReset().mockResolvedValue([])
  findPublishedPage.mockReset()
})

describe('Services catalogue (PUB-F03-S01)', () => {
  it('should show the title and the summary of each service (AC01)', async () => {
    vi.mocked(findAllServices).mockResolvedValue([service(1, 'Alpha'), service(2, 'Beta')])

    const { container } = render(await ServicesCatalogue())

    expect(container.querySelectorAll('[data-testid="services-catalogue-item"]')).toHaveLength(2)
    expect(screen.getByRole('heading', { level: 2, name: 'Alpha' })).toBeTruthy()
    expect(screen.getByText('Beta summary')).toBeTruthy()
  })

  it('should show the icon or image of a service that has one (AC02)', async () => {
    vi.mocked(findAllServices).mockResolvedValue([service(1, 'Alpha', photo), service(2, 'Beta')])

    const { container } = render(await ServicesCatalogue())

    expect(container.querySelectorAll('img')).toHaveLength(1)
  })

  it('should keep the order the list gives, which is the CMS sort order (AC03)', async () => {
    vi.mocked(findAllServices).mockResolvedValue([
      service(1, 'Zulu'),
      service(2, 'Alpha'),
      service(3, 'Mike'),
    ])

    render(await ServicesCatalogue())

    const titles = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(titles).toEqual(['Zulu', 'Alpha', 'Mike'])
  })
})

describe('Services list links (PUB-F03-S03-AC01, AC02)', () => {
  it('should link every service to its detail address /services/{slug}', async () => {
    vi.mocked(findAllServices).mockResolvedValue([service(1, 'Alpha'), service(2, 'Beta')])

    const { container } = render(await ServicesCatalogue())

    const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(['/services/alpha', '/services/beta'])
  })

  it('should name the service in each link so it is clear to a screen reader', async () => {
    vi.mocked(findAllServices).mockResolvedValue([service(1, 'Alpha')])

    render(await ServicesCatalogue())

    expect(screen.getByRole('link', { name: 'Explore service: Alpha' })).toBeTruthy()
  })
})

describe('Services empty state (PUB-F03-S07)', () => {
  it('should show a friendly message and no list when there are no services (AC01, AC03, AC04)', async () => {
    const { container } = render(await ServicesCatalogue())

    expect(screen.getByText(NO_SERVICES_MESSAGE)).toBeTruthy()
    expect(container.querySelector('ul')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('should keep the catalogue section so the layout stays the same (AC02)', async () => {
    const { container } = render(await ServicesCatalogue())

    expect(container.querySelector('section[data-block-type="servicesList"]')).toBeTruthy()
  })
})

describe('Services introduction and call to action (PUB-F03-S02)', () => {
  it('should show the Hero text as the h1 above the catalogue (AC01)', () => {
    const { container } = renderServices([hero])

    expect(screen.getByRole('heading', { level: 1, name: 'Expertise' })).toBeTruthy()
    expect(screen.getByText('Intro text')).toBeTruthy()
    const order = [...container.querySelectorAll('section')].map((s) => s.dataset.testid ?? 'intro')
    expect(order).toEqual(['intro', 'catalogue'])
  })

  it('should use the page title as the h1 when the page has no Hero', () => {
    renderServices([], 'Our services')

    expect(screen.getByRole('heading', { level: 1, name: 'Our services' })).toBeTruthy()
  })

  it('should show the call to action with a link to Contact after the catalogue (AC02, AC03)', () => {
    const { container } = renderServices([hero, cta])

    expect(screen.getByRole('link', { name: 'Contact us' }).getAttribute('href')).toBe('/contact')
    const order = [...container.querySelectorAll('section')].map(
      (s) => s.dataset.testid ?? s.dataset.blockType,
    )
    expect(order).toEqual(['hero', 'catalogue', 'cta'])
  })

  it('should show the catalogue only once when the page also has a Services list block', () => {
    const { container } = renderServices([hero, listBlock])

    expect(container.querySelectorAll('[data-testid="catalogue"]')).toHaveLength(1)
    expect(container.querySelectorAll('section[data-block-type="servicesList"]')).toHaveLength(0)
  })
})

describe('Services page route (PUB-F03)', () => {
  it('should read the published page with the slug services', async () => {
    findPublishedPage.mockResolvedValue({ title: 'Services', layout: [] })

    await ServicesPage()

    expect(findPublishedPage).toHaveBeenCalledWith('services')
  })

  it('should still answer with the catalogue when there is no published Services page', async () => {
    findPublishedPage.mockResolvedValue(undefined)

    const main = (await ServicesPage()) as {
      props: { children: { props: { children: { props: Record<string, unknown> } } } }
    }
    const renderer = main.props.children.props.children.props as {
      blocks: unknown
      services: { title: string; catalogue: { type: unknown } }
    }

    expect(renderer.blocks).toBeUndefined()
    expect(renderer.services.title).toBe('Services')
    expect(renderer.services.catalogue.type).toBe(ServicesCatalogue)
  })

  it('should let an administrator create a page with the slug services', () => {
    expect(RESERVED_SLUGS).not.toContain('services')
    expect(validateSlugFormat('services')).toBe(true)
  })
})
