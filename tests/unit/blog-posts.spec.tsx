import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { findPublishedPostsPage } = vi.hoisted(() => ({ findPublishedPostsPage: vi.fn() }))

// The data helper reads the database. Its query is covered by the end-to-end specs.
vi.mock('@/lib/published-posts', () => ({ findPublishedPostsPage }))

import { BlogPosts } from '@/components/BlogPosts'

const photo = { id: 1, alt: 'Team at a table', url: '/media/a.png', width: 100, height: 80 }

const post = (id: number, title: string, featuredImage: unknown = null) => ({
  id,
  title,
  slug: title.toLowerCase(),
  excerpt: `${title} excerpt`,
  publishedAt: '2026-10-23T00:00:00.000Z',
  updatedAt: '',
  featuredImage: featuredImage as never,
})

beforeEach(() => {
  findPublishedPostsPage.mockReset().mockResolvedValue([])
})

describe('Blog list (PUB-F04-S01)', () => {
  it('should keep the order the list gives, which is newest first (AC01)', async () => {
    findPublishedPostsPage.mockResolvedValue([
      post(3, 'Newest'),
      post(2, 'Middle'),
      post(1, 'Oldest'),
    ])

    render(await BlogPosts({ page: 1, totalPages: 1 }))

    const titles = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(titles).toEqual(['Newest', 'Middle', 'Oldest'])
  })

  it('should show the title of each post card (AC02)', async () => {
    findPublishedPostsPage.mockResolvedValue([post(1, 'Alpha'), post(2, 'Beta')])

    const { container } = render(await BlogPosts({ page: 1, totalPages: 1 }))

    expect(container.querySelectorAll('[data-testid="blog-post-item"]')).toHaveLength(2)
    expect(screen.getByRole('heading', { level: 2, name: 'Alpha' })).toBeTruthy()
  })

  it('should show the excerpt, the image and the date of a post card (AC03)', async () => {
    findPublishedPostsPage.mockResolvedValue([post(1, 'Alpha', photo)])

    const { container } = render(await BlogPosts({ page: 1, totalPages: 1 }))

    expect(screen.getByText('Alpha excerpt')).toBeTruthy()
    expect(container.querySelectorAll('img')).toHaveLength(1)
    expect(screen.getByText('23 October 2026').getAttribute('datetime')).toBe(
      '2026-10-23T00:00:00.000Z',
    )
  })

  it('should ask the data helper for the page it was given (S03-AC01)', async () => {
    await BlogPosts({ page: 3, totalPages: 5 })

    expect(findPublishedPostsPage).toHaveBeenCalledWith(3)
  })

  it('should show the empty state, not a blank list, when the page has no posts left (S04-AC02)', async () => {
    const { container } = render(await BlogPosts({ page: 1, totalPages: 1 }))

    expect(screen.getByText('No posts yet')).toBeTruthy()
    expect(container.querySelector('ul')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('Blog post links (PUB-F04-S02)', () => {
  it('should link every card to its post at /blog/{slug} (AC01)', async () => {
    findPublishedPostsPage.mockResolvedValue([post(1, 'Alpha'), post(2, 'Beta')])

    const { container } = render(await BlogPosts({ page: 1, totalPages: 1 }))

    const hrefs = [...container.querySelectorAll('li a')].map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(['/blog/alpha', '/blog/beta'])
  })
})

describe('Blog cards without an image (PUB-F04-S05)', () => {
  it('should show a card without an image when the post has none (AC01)', async () => {
    findPublishedPostsPage.mockResolvedValue([post(1, 'Alpha')])

    const { container } = render(await BlogPosts({ page: 1, totalPages: 1 }))

    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: 'Alpha' })).toBeTruthy()
    expect(screen.getByText('Alpha excerpt')).toBeTruthy()
  })

  it('should give a card with and a card without an image the same card style (AC02)', async () => {
    findPublishedPostsPage.mockResolvedValue([post(1, 'Alpha', photo), post(2, 'Beta')])

    const { container } = render(await BlogPosts({ page: 1, totalPages: 1 }))

    const [first, second] = [...container.querySelectorAll('[data-testid="blog-post-item"]')]
    expect(first.className).toBe(second.className)
  })

  it('should show a card without an image when the image file is incomplete', async () => {
    findPublishedPostsPage.mockResolvedValue([post(1, 'Alpha', { id: 9, alt: 'x', url: null })])

    const { container } = render(await BlogPosts({ page: 1, totalPages: 1 }))

    expect(container.querySelector('img')).toBeNull()
  })
})
