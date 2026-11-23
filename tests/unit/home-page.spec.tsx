import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import HomePage from '@/app/(frontend)/page'

describe('home page', () => {
  it('should render the main heading', () => {
    render(<HomePage />)
    expect(screen.getByRole('heading', { level: 1, name: 'Web CMS' })).toBeTruthy()
  })

  it('should link to the admin path', () => {
    render(<HomePage />)
    const link = screen.getByRole('link', { name: 'Go to admin' })
    expect(link.getAttribute('href')).toBe('/admin')
  })
})

describe('home page refresh (CMS-F07-S08-AC05)', () => {
  it('should be rebuilt at least every 60 seconds', async () => {
    const page = await import('@/app/(frontend)/page')

    expect(page.revalidate).toBe(60)
  })
})
