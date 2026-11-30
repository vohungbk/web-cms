import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import ErrorPage from '@/app/(frontend)/error'
import { BlogPagination } from '@/components/BlogPagination'
import { BlogEmpty, BlogSkeleton } from '@/components/BlogStates'
import { blogPageHref, parseBlogPage } from '@/lib/blog-page'
import { POSTS_PER_PAGE } from '@/lib/published-posts'

const hrefs = (container: HTMLElement) =>
  [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))

describe('Blog page number (PUB-F04-S03)', () => {
  it('should use 9 posts per page (AC04)', () => {
    expect(POSTS_PER_PAGE).toBe(9)
  })

  it('should read no page as the first page', () => {
    expect(parseBlogPage(undefined)).toBe(1)
  })

  it.each([
    ['1', 1],
    ['2', 2],
    ['10', 10],
    ['999999', 999999],
  ])('should read "%s" as page %i', (value, expected) => {
    expect(parseBlogPage(value)).toBe(expected)
  })

  it.each(['0', '-1', 'abc', '1.5', '01', ' 2', '1234567', '', ['1', '2']])(
    'should reject %j as a page number (AC02)',
    (value) => {
      expect(parseBlogPage(value)).toBeNull()
    },
  )

  it('should keep the plain /blog address for the first page', () => {
    expect(blogPageHref(1)).toBe('/blog')
    expect(blogPageHref(3)).toBe('/blog?page=3')
  })
})

describe('Blog pagination (PUB-F04-S03)', () => {
  it('should show a numbered link for every page except the current one (AC01, AC04)', () => {
    const { container } = render(<BlogPagination page={2} totalPages={4} />)

    expect(hrefs(container)).toEqual([
      '/blog',
      '/blog',
      '/blog?page=3',
      '/blog?page=4',
      '/blog?page=3',
    ])
    expect(screen.getByRole('link', { name: 'Page 3' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Page 2' })).toBeNull()
  })

  it('should mark the current page and say which page it is (AC01)', () => {
    render(<BlogPagination page={3} totalPages={5} />)

    expect(screen.getByText('3', { selector: '[aria-current="page"]' })).toBeTruthy()
    expect(screen.getByText('Page 3 of 5')).toBeTruthy()
  })

  it('should link Previous and Next on a middle page (AC01)', () => {
    render(<BlogPagination page={3} totalPages={5} />)

    expect(screen.getByRole('link', { name: 'Previous' }).getAttribute('href')).toBe('/blog?page=2')
    expect(screen.getByRole('link', { name: 'Next' }).getAttribute('href')).toBe('/blog?page=4')
  })

  it('should leave Previous without a link on the first page', () => {
    render(<BlogPagination page={1} totalPages={5} />)

    expect(screen.queryByRole('link', { name: 'Previous' })).toBeNull()
    expect(screen.getByText('Previous').getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByRole('link', { name: 'Next' })).toBeTruthy()
  })

  it('should offer no further control on the last page (AC05)', () => {
    render(<BlogPagination page={5} totalPages={5} />)

    expect(screen.queryByRole('link', { name: 'Next' })).toBeNull()
    expect(screen.getByText('Next').getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByRole('link', { name: 'Previous' })).toBeTruthy()
  })

  it('should go back to the plain /blog address from page 2', () => {
    render(<BlogPagination page={2} totalPages={3} />)

    expect(screen.getByRole('link', { name: 'Previous' }).getAttribute('href')).toBe('/blog')
  })

  it('should show nothing when all the posts fit on one page', () => {
    const { container } = render(<BlogPagination page={1} totalPages={1} />)

    expect(container.firstChild).toBeNull()
  })

  it('should be a navigation landmark with a name', () => {
    render(<BlogPagination page={1} totalPages={2} />)

    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeTruthy()
  })
})

describe('Blog loading state (PUB-F04-S07-AC01)', () => {
  it('should say it is loading and show 6 card placeholders', () => {
    const { container } = render(<BlogSkeleton />)

    expect(screen.getByRole('status').textContent).toContain('Loading')
    expect(container.querySelectorAll('li')).toHaveLength(6)
  })

  it('should not show pagination while loading', () => {
    render(<BlogSkeleton />)

    expect(screen.queryByRole('navigation')).toBeNull()
  })
})

describe('Blog empty state (PUB-F04-S04)', () => {
  it('should show a friendly message in a panel that keeps its height (AC01, AC02)', () => {
    const { container } = render(<BlogEmpty />)

    expect(screen.getByRole('heading', { level: 2, name: 'No posts yet' })).toBeTruthy()
    expect(screen.getByText(/Check back soon/)).toBeTruthy()
    expect(container.firstElementChild?.className).toContain('min-h-80')
  })
})

describe('Blog error state (PUB-F04-S03-AC03, S07-AC02)', () => {
  it('should show a friendly message and let the visitor try again', () => {
    const retry = vi.fn()
    render(<ErrorPage error={new Error('database down')} retry={retry} />)

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(retry).toHaveBeenCalledTimes(1)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Something didn’t go as planned.' }),
    ).toBeTruthy()
    expect(screen.queryByText(/database down/)).toBeNull()
  })
})
