import { fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

import UnknownAddress from '@/app/(frontend)/[...path]/page'
import ErrorPage from '@/app/(frontend)/error'
import NotFound from '@/app/(frontend)/not-found'
import GlobalError from '@/app/global-error'

describe('not found page (PUB-F11-S01, S02)', () => {
  it('should explain that the page was not found with the placeholder copy (S01-AC01, AC03)', () => {
    render(<NotFound />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'A little off the beaten path.' }),
    ).toBeTruthy()
    expect(screen.getByText(/We can’t find the page you’re looking for/)).toBeTruthy()
    expect(screen.getByRole('main')).toBeTruthy()
  })

  it('should link back to Home (S02-AC01, AC02)', () => {
    render(<NotFound />)

    expect(screen.getByRole('link', { name: 'Go home' }).getAttribute('href')).toBe('/')
  })

  it('should treat an address that no route knows as not found (S01-AC01)', () => {
    expect(() => UnknownAddress()).toThrow('NEXT_NOT_FOUND')
  })
})

describe('error page (PUB-F11-S02, S03, S04)', () => {
  it('should show the placeholder copy without the error details (S03-AC01 to AC04)', () => {
    const error = new Error(
      'connection string postgresql://user:secret@host/db at /app/src/x.ts:1:1',
    )
    render(<ErrorPage error={error} retry={() => {}} />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Something didn’t go as planned.' }),
    ).toBeTruthy()
    expect(document.body.textContent).not.toContain('secret')
    expect(document.body.textContent).not.toContain('/app/src')
  })

  it('should offer a retry that asks for the page again (S04-AC01, AC02)', () => {
    const retry = vi.fn()
    render(<ErrorPage error={new Error('x')} retry={retry} />)

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(retry).toHaveBeenCalledTimes(1)
  })

  it('should link back to Home (S02-AC03, S04-AC03)', () => {
    render(<ErrorPage error={new Error('x')} retry={() => {}} />)

    expect(screen.getByRole('link', { name: 'Go home' }).getAttribute('href')).toBe('/')
  })
})

describe('fallback error message (PUB-F11-S10)', () => {
  const html = renderToStaticMarkup(
    <GlobalError error={new Error('leak /app/x.ts')} retry={() => {}} />,
  )

  it('should be a whole document with a message, so the page is never blank (AC01, AC03)', () => {
    expect(html).toContain('<html')
    expect(html).toContain('<body')
    expect(html).toContain('Something didn’t go as planned.')
  })

  it('should show no technical details (AC02)', () => {
    expect(html).not.toContain('leak')
    expect(html).not.toContain('/app/x.ts')
  })
})
