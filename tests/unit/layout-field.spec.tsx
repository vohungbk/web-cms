import type { ComponentProps } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LayoutField } from '@/components/LayoutField'

const ui = vi.hoisted(() => ({
  rows: [] as Array<{ id: string; blockType: string }>,
  removeFieldRow: vi.fn(),
  openModal: vi.fn(),
  closeModal: vi.fn(),
  onConfirm: undefined as undefined | (() => void),
}))

vi.mock('@payloadcms/ui', () => ({
  // Two rows with a menu, like Payload draws them. The menu item sits outside the row, as it
  // does in Payload because the menu is drawn in a portal.
  BlocksField: () => (
    <div>
      {ui.rows.map((row, i) => (
        <div key={row.id} id={`layout-row-${i}`}>
          <button type="button">menu {i}</button>
        </div>
      ))}
    </div>
  ),
  ConfirmationModal: (props: { onConfirm: () => void }) => {
    ui.onConfirm = props.onConfirm
    return null
  },
  useForm: () => ({ removeFieldRow: ui.removeFieldRow }),
  useFormFields: (select: (state: [Record<string, unknown>]) => unknown) =>
    select([{ layout: { rows: ui.rows } }]),
  useModal: () => ({ openModal: ui.openModal, closeModal: ui.closeModal }),
}))

const props = {
  path: 'layout',
  field: { blocks: [{ slug: 'hero' }, { slug: 'cta' }] },
} as unknown as ComponentProps<typeof LayoutField>

const rowsOf = (...types: string[]) => types.map((blockType, i) => ({ id: `r${i}`, blockType }))

// The Remove item of Payload's row menu, added to the page the way a portal does.
function openRemoveMenu(rowButton: string) {
  fireEvent.click(screen.getByText(rowButton))
  const item = document.createElement('button')
  item.className = 'array-actions__remove'
  document.body.append(item)
  return item
}

describe('layout field (CMS-F03)', () => {
  beforeEach(() => {
    Object.assign(ui, { rows: [], onConfirm: undefined })
    ui.removeFieldRow.mockReset()
    ui.openModal.mockReset()
    ui.closeModal.mockReset()
    document.body.innerHTML = ''
  })

  it('should show a prompt to add a block when the page has no blocks (S13-AC01)', () => {
    render(<LayoutField {...props} />)
    expect(screen.getByTestId('no-blocks-prompt')).toBeTruthy()
  })

  it('should not show the prompt when the page has blocks (S13-AC01)', () => {
    ui.rows = rowsOf('hero')
    render(<LayoutField {...props} />)
    expect(screen.queryByTestId('no-blocks-prompt')).toBeNull()
  })

  it('should show a message at 30 blocks and not before (S12-AC03)', () => {
    ui.rows = rowsOf(...Array<string>(29).fill('hero'))
    const { unmount } = render(<LayoutField {...props} />)
    expect(screen.queryByTestId('block-limit-message')).toBeNull()
    unmount()

    ui.rows = rowsOf(...Array<string>(30).fill('hero'))
    render(<LayoutField {...props} />)
    expect(screen.getByTestId('block-limit-message').textContent).toContain('at most 30 blocks')
  })

  it('should inform the administrator about a block of a removed type (S11-AC04)', () => {
    ui.rows = rowsOf('hero', 'gallery')
    render(<LayoutField {...props} />)
    expect(screen.getByTestId('unknown-blocks-notice')).toBeTruthy()
  })

  it('should not warn when every block type still exists (S11-AC04)', () => {
    ui.rows = rowsOf('hero', 'cta')
    render(<LayoutField {...props} />)
    expect(screen.queryByTestId('unknown-blocks-notice')).toBeNull()
  })

  it('should ask before removing and keep the block until the administrator confirms (S02-AC01)', () => {
    ui.rows = rowsOf('hero', 'cta')
    render(<LayoutField {...props} />)

    fireEvent.click(openRemoveMenu('menu 1'))

    expect(ui.openModal).toHaveBeenCalledOnce()
    expect(ui.removeFieldRow).not.toHaveBeenCalled()

    act(() => ui.onConfirm?.())
    expect(ui.removeFieldRow).toHaveBeenCalledWith({ path: 'layout', rowIndex: 1 })
  })

  it('should keep the block when the administrator cancels (S02-AC02)', () => {
    ui.rows = rowsOf('hero', 'cta')
    render(<LayoutField {...props} />)

    fireEvent.click(openRemoveMenu('menu 0'))
    // Cancel only closes the dialog: Payload's own handler never ran.
    expect(ui.removeFieldRow).not.toHaveBeenCalled()
  })
})
