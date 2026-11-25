import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@payloadcms/ui', () => ({
  Button: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  useConfig: () => ({ config: { routes: { admin: '/admin' } } }),
  useDocumentInfo: () => ({ collectionSlug: 'contactSubmissions' }),
}))
vi.mock('@payloadcms/ui/shared', () => ({
  formatAdminURL: ({ adminRoute, path }: { adminRoute: string; path: string }) =>
    `${adminRoute}${path}`,
}))

import { CancelButton } from '@/components/CancelButton'

describe('CancelButton (CMS-F09-S02-AC03)', () => {
  it('should say Cancel and link to the list when no label is given', () => {
    render(<CancelButton />)

    const link = screen.getByRole('link', { name: 'Cancel' })
    expect(link.getAttribute('href')).toBe('/admin/collections/contactSubmissions')
  })

  it('should show the label it is given and still link to the list', () => {
    render(<CancelButton label="Back" />)

    const link = screen.getByRole('link', { name: 'Back' })
    expect(link.getAttribute('href')).toBe('/admin/collections/contactSubmissions')
  })
})
