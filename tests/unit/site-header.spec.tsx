import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { SiteHeader } from '@/components/SiteHeader'

const getSiteSettings = vi.hoisted(() => vi.fn())
vi.mock('@/lib/site-settings', () => ({ getSiteSettings }))
// The header holds the main menu, which reads the current path.
vi.mock('next/navigation', () => ({ usePathname: () => '/' }))

const logo = { url: '/media/logo.png', alt: 'Acme logo', width: 200, height: 50, caption: null }
const renderHeader = async () => render(await SiteHeader())

describe('site header (CMS-F07-S02-AC04, R3)', () => {
  it('should show the logo as decorative, because the site name is next to it (PUB-F10-S07-AC02)', async () => {
    getSiteSettings.mockResolvedValue({ siteName: 'Acme', logo })
    const { container } = await renderHeader()

    expect(container.querySelector('img')?.getAttribute('alt')).toBe('')
    expect(screen.getByRole('link', { name: 'Acme' })).toBeTruthy()
  })

  it('should show the site name as text when the logo is deleted', async () => {
    getSiteSettings.mockResolvedValue({ siteName: 'Acme', logo: null })
    await renderHeader()

    expect(screen.getByRole('link', { name: 'Acme' }).getAttribute('href')).toBe('/')
    expect(screen.queryByRole('img')).toBeNull()
  })

  it('should not add a second main heading to the page', async () => {
    getSiteSettings.mockResolvedValue({ siteName: 'Acme', logo: null })
    await renderHeader()

    expect(screen.queryByRole('heading')).toBeNull()
  })
})
