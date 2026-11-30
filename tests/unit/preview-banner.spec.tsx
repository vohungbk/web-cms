import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { isPreviewing } = vi.hoisted(() => ({ isPreviewing: vi.fn() }))

vi.mock('@/lib/preview', () => ({ isPreviewing }))

import { PreviewBanner } from '@/components/PreviewBanner'

beforeEach(() => isPreviewing.mockReset())

describe('Preview banner (CMS-F10-S02)', () => {
  it('should say it is a preview and offer Close when an administrator previews (AC01)', async () => {
    isPreviewing.mockResolvedValue(true)

    render(await PreviewBanner())

    expect(screen.getByTestId('preview-banner').textContent).toContain('Preview')
    const close = screen.getByRole('button', { name: 'Close preview' })
    expect(close.closest('form')?.getAttribute('action')).toBe('/api/preview/exit')
    expect(close.closest('form')?.getAttribute('method')).toBe('post')
  })

  it('should show nothing to a visitor on a live page (AC03)', async () => {
    isPreviewing.mockResolvedValue(false)

    const { container } = render(await PreviewBanner())

    expect(container.innerHTML).toBe('')
  })
})
