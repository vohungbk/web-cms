import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { useFormModified, info } = vi.hoisted(() => ({
  useFormModified: vi.fn(),
  info: vi.fn(),
}))

// Payload's own button and form state need the admin app. Their behaviour is not under test here.
vi.mock('@payloadcms/ui', () => ({
  PreviewButton: () => (
    <a id="preview-button" href="#preview">
      Preview
    </a>
  ),
  toast: { info },
  useFormModified,
}))

import { Pages } from '@/collections/Pages'
import { Posts } from '@/collections/Posts'
import { PreviewButtonWithHint } from '@/components/PreviewButtonWithHint'

beforeEach(() => {
  useFormModified.mockReset()
  info.mockReset()
})

describe('Preview button with the save-first hint (CMS-F10-S06-AC03)', () => {
  it('should tell the administrator to save first when there are unsaved edits', () => {
    useFormModified.mockReturnValue(true)
    render(<PreviewButtonWithHint />)

    fireEvent.click(screen.getByRole('link', { name: 'Preview' }))

    expect(info).toHaveBeenCalledWith(expect.stringContaining('Save your changes first'))
  })

  it('should show no message when everything is saved', () => {
    useFormModified.mockReturnValue(false)
    render(<PreviewButtonWithHint />)

    fireEvent.click(screen.getByRole('link', { name: 'Preview' }))

    expect(info).not.toHaveBeenCalled()
  })

  it.each([
    ['pages', Pages],
    ['posts', Posts],
  ])('should replace the Preview button of the %s editor', (_name, collection) => {
    expect(collection.admin?.components?.edit?.PreviewButton).toBe(
      '/components/PreviewButtonWithHint#PreviewButtonWithHint',
    )
  })
})
