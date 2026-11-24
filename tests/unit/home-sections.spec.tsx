import { render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { HomeLatestPosts, HomeServices } from '@/components/HomeSections'
import { findPublishedPosts } from '@/lib/published-posts'
import { findAllServices, findFeaturedServices } from '@/lib/services'

// The data helpers read the database. Their queries are covered by the end-to-end specs.
vi.mock('@/lib/services', () => ({ findAllServices: vi.fn(), findFeaturedServices: vi.fn() }))
vi.mock('@/lib/published-posts', () => ({ findPublishedPosts: vi.fn() }))

const service = (id: number, title: string) => ({
  id,
  title,
  slug: title.toLowerCase(),
  summary: `${title} summary`,
  image: null,
  isFeatured: true,
  updatedAt: '',
  createdAt: '',
})
const image = { id: 1, alt: 'Team', url: '/media/team.png', width: 800, height: 600 }
const post = (id: number, title: string, featuredImage: unknown = null) => ({
  id,
  title,
  slug: title.toLowerCase(),
  excerpt: `${title} excerpt`,
  publishedAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '',
  featuredImage: featuredImage as never,
})

const servicesBlock = (heading?: string) => ({
  id: 's',
  blockType: 'servicesList' as const,
  mode: 'featured' as const,
  heading,
})
const postsBlock = (heading?: string) => ({
  id: 'p',
  blockType: 'featuredPosts' as const,
  heading,
})

const links = (container: HTMLElement) =>
  [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))

describe('Home featured services (PUB-F01-S03)', () => {
  beforeEach(() => {
    vi.mocked(findAllServices).mockReset().mockResolvedValue([])
    vi.mocked(findFeaturedServices)
      .mockReset()
      .mockResolvedValue([service(1, 'Alpha'), service(2, 'Beta')])
  })

  it('should show the featured services with a link to all services (AC01)', async () => {
    const { container } = render(await HomeServices({ block: servicesBlock('How we help') }))

    expect(container.querySelectorAll('[data-testid="services-list-item"]')).toHaveLength(2)
    expect(findFeaturedServices).toHaveBeenCalled()
    expect(links(container)).toContain('/services')
    expect(container.textContent).toContain('All services')
  })

  it('should keep the order the services are read in (AC02)', async () => {
    const { container } = render(await HomeServices({ block: servicesBlock('How we help') }))

    expect([...container.querySelectorAll('h3')].map((h) => h.textContent)).toEqual([
      'Alpha',
      'Beta',
    ])
  })

  it('should open the Services page from every service card (S06-AC02)', async () => {
    const { container } = render(await HomeServices({ block: servicesBlock('How we help') }))

    expect(links(container)).toEqual(['/services', '/services', '/services'])
  })

  it('should draw nothing, heading and link included, when no service is featured (AC03, AC05)', async () => {
    vi.mocked(findFeaturedServices).mockResolvedValue([])

    const { container } = render(await HomeServices({ block: servicesBlock('How we help') }))

    expect(container.innerHTML).toBe('')
  })

  it('should use h2 for the card titles when the block has no heading', async () => {
    const { container } = render(await HomeServices({ block: servicesBlock() }))

    expect(container.querySelectorAll('h2')).toHaveLength(2)
    expect(container.querySelector('h3')).toBeNull()
  })

  it('should name each Explore service link by its service for screen readers', async () => {
    const { container } = render(await HomeServices({ block: servicesBlock('How we help') }))

    const cardLinks = [...container.querySelectorAll('li a')].map((a) => a.textContent)

    expect(cardLinks[0]).toContain('Explore service: Alpha')
    expect(cardLinks[1]).toContain('Explore service: Beta')
  })
})

describe('Home selected content (PUB-F01-S04)', () => {
  beforeEach(() => {
    vi.mocked(findPublishedPosts)
      .mockReset()
      .mockResolvedValue([post(1, 'One', image), post(2, 'Two'), post(3, 'Three')])
  })

  it('should ask for the latest 3 published posts (AC03)', async () => {
    render(await HomeLatestPosts({ block: postsBlock('From the blog') }))

    expect(findPublishedPosts).toHaveBeenCalledWith(3)
  })

  it('should show each post with a link to its blog page (AC01, AC02)', async () => {
    const { container } = render(await HomeLatestPosts({ block: postsBlock('From the blog') }))

    expect(container.querySelectorAll('[data-testid="featured-post-item"]')).toHaveLength(3)
    expect(links(container)).toEqual(['/blog', '/blog/one', '/blog/two', '/blog/three'])
    expect(container.textContent).toContain('All articles')
  })

  it('should show the featured image when it is usable and leave it out otherwise', async () => {
    const { container } = render(await HomeLatestPosts({ block: postsBlock('From the blog') }))
    const [first, second] = [...container.querySelectorAll('li')]

    expect(first.querySelector('img')).not.toBeNull()
    expect(second.querySelector('img')).toBeNull()
  })

  it('should draw nothing, without an error, when no post is published (AC04)', async () => {
    vi.mocked(findPublishedPosts).mockResolvedValue([])

    const { container } = render(await HomeLatestPosts({ block: postsBlock('From the blog') }))

    expect(container.innerHTML).toBe('')
  })
})
