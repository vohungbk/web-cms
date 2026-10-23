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
