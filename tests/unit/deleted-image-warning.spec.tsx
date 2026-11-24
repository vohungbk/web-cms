import type { ComponentProps } from 'react'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { DeletedImageWarning } from '@/components/DeletedImageWarning'
import { IMAGE_DELETED_WARNING } from '@/lib/validation/page-blocks'

const ui = vi.hoisted(() => ({
  saved: [] as Array<Record<string, unknown>>,
  fields: {} as Record<string, { value: unknown }>,
}))

vi.mock('@payloadcms/ui', () => ({
  useDocumentInfo: () => ({ initialData: { layout: ui.saved } }),
  useFormFields: (select: (state: [Record<string, unknown>]) => unknown) => select([ui.fields]),
}))

const props = { path: 'layout.0.imageWarning' } as unknown as ComponentProps<
  typeof DeletedImageWarning
>

const show = () => render(<DeletedImageWarning {...props} />)

describe('deleted image warning (CMS-F03-S05-AC03)', () => {
  beforeEach(() => {
    ui.saved = [{ id: 'a', blockType: 'imageWithText', image: null }]
    ui.fields = { 'layout.0.id': { value: 'a' }, 'layout.0.image': { value: null } }
  })

  it('should warn when a saved block lost its image', () => {
    show()
    expect(screen.getByRole('alert').textContent).toBe(IMAGE_DELETED_WARNING)
  })

  it('should not warn when the block still has its image', () => {
    ui.saved = [{ id: 'a', blockType: 'imageWithText', image: 5 }]
    show()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('should not warn for a block that was just added', () => {
    ui.fields['layout.0.id'] = { value: 'new' }
    show()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('should stop warning once another image is chosen', () => {
    ui.fields['layout.0.image'] = { value: 9 }
    show()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
