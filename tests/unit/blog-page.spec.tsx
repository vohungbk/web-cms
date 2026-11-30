import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { countPublishedPostPages } = vi.hoisted(() => ({ countPublishedPostPages: vi.fn() }))

// The data helper reads the database. Its query is covered by the end-to-end specs.
// The sections of the site do not matter here: none is switched off.
vi.mock('@/lib/site-settings', () => ({ getSiteSettings: vi.fn().mockResolvedValue({}) }))
vi.mock('@/lib/published-posts', () => ({ countPublishedPostPages }))
// The list reads the database too, and its own spec covers it. Here only the page is looked at.
vi.mock('@/components/BlogPosts', () => ({
  BlogPosts: ({ page, totalPages }: { page: number; totalPages: number }) => (
    <p data-testid="posts">{`${page}/${totalPages}`}</p>
  ),
}))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

import BlogPage from '@/app/(frontend)/blog/page'

const open = (page?: string | string[]) =>
  BlogPage({ searchParams: Promise.resolve(page === undefined ? {} : { page }) })

beforeEach(() => {
  countPublishedPostPages.mockReset().mockResolvedValue(3)
})

describe('Blog page (PUB-F04)', () => {
  it('should show the page heading as the only h1', async () => {
    render(await open())

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(
      screen.getByRole('heading', { level: 1, name: 'A fresh perspective on business.' }),
    ).toBeTruthy()
  })

  it('should show the first page when no page is asked for (S03-AC01)', async () => {
    render(await open())

    expect(screen.getByTestId('posts').textContent).toBe('1/3')
  })

  it('should show the page that is asked for (S03-AC01)', async () => {
    render(await open('2'))

    expect(screen.getByTestId('posts').textContent).toBe('2/3')
  })

  it('should show the last page when it is asked for (S03-AC05)', async () => {
    render(await open('3'))

    expect(screen.getByTestId('posts').textContent).toBe('3/3')
  })

  it('should answer not found for a page beyond the last page (S03-AC02)', async () => {
    await expect(open('4')).rejects.toThrow('NEXT_NOT_FOUND')
  })

  it.each(['0', '-1', 'abc', '1.5', '2x', '1234567', ''])(
    'should answer not found when the page is "%s" (S03-AC02)',
    async (value) => {
      await expect(open(value)).rejects.toThrow('NEXT_NOT_FOUND')
    },
  )

  it('should answer not found when the page is given twice (S03-AC02)', async () => {
    await expect(open(['1', '2'])).rejects.toThrow('NEXT_NOT_FOUND')
  })

  it('should show the empty state and no list when there are no posts (S04-AC01, AC03, AC04)', async () => {
    countPublishedPostPages.mockResolvedValue(0)

    render(await open())

    expect(screen.getByText('No posts yet')).toBeTruthy()
    expect(screen.queryByTestId('posts')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('should show the empty state for page 1 and answer not found for page 2 without posts (S04-AC02)', async () => {
    countPublishedPostPages.mockResolvedValue(0)

    await expect(open('2')).rejects.toThrow('NEXT_NOT_FOUND')
  })

  it('should fail, so the error page can show, when the count cannot be read (S07-AC02)', async () => {
    countPublishedPostPages.mockRejectedValue(new Error('database down'))

    await expect(open()).rejects.toThrow('database down')
  })
})
