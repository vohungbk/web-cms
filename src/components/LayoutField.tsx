'use client'

import { BlocksField, ConfirmationModal, useForm, useFormFields, useModal } from '@payloadcms/ui'
import type { BlocksFieldClientComponent } from 'payload'
import { useEffect, useRef } from 'react'

import {
  BLOCK_LIMIT_MESSAGE,
  MAX_BLOCKS,
  NO_BLOCKS_MESSAGE,
  UNKNOWN_BLOCKS_MESSAGE,
  keepKnownBlocks,
} from '@/lib/blocks'

const MODAL_SLUG = 'confirm-remove-block'

// Payload removes a block at once. This wraps its block editor to add what CMS-F03 asks for:
// a prompt when the page has no blocks (S13), a confirmation before a block is removed (S02),
// a message at the block limit (S12) and a notice for blocks of a removed type (S11).
export const LayoutField: BlocksFieldClientComponent = (props) => {
  const { path, field } = props
  const { removeFieldRow } = useForm()
  const { openModal, closeModal } = useModal()
  const rows = useFormFields(([fields]) => fields[path]?.rows) as
    Array<{ id: string; blockType?: string }> | undefined
  const wrapper = useRef<HTMLDivElement>(null)
  // The row whose menu was used last. The menu is drawn outside the field, so its Remove item
  // does not say which block it belongs to.
  const lastRow = useRef<number | null>(null)

  useEffect(() => {
    const rowIndexOf = (element: Element | null) => {
      const id = element?.closest('[id^="' + path + '-row-"]')?.id
      const index = id ? Number(id.slice(path.length + 5)) : NaN
      return Number.isInteger(index) ? index : null
    }
    // Runs before React's own handlers, so the block stays until the administrator confirms.
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null
      if (!target) return
      if (wrapper.current?.contains(target)) lastRow.current = rowIndexOf(target) ?? lastRow.current
      if (!target.closest('.array-actions__remove') || lastRow.current === null) return
      event.preventDefault()
      event.stopPropagation()
      openModal(MODAL_SLUG)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [path, openModal])

  const blockTypes = field.blocks.map((block) => block.slug)
  const count = rows?.length ?? 0
  const hasUnknown = keepKnownBlocks(rows, blockTypes).length < count

  return (
    <div ref={wrapper}>
      {hasUnknown && (
        <p role="alert" data-testid="unknown-blocks-notice" className="field-description">
          {UNKNOWN_BLOCKS_MESSAGE}
        </p>
      )}
      <BlocksField {...props} />
      {count === 0 && (
        <p data-testid="no-blocks-prompt" className="field-description">
          {NO_BLOCKS_MESSAGE}
        </p>
      )}
      {count >= MAX_BLOCKS && (
        <p role="alert" data-testid="block-limit-message" className="field-description">
          {BLOCK_LIMIT_MESSAGE}
        </p>
      )}
      <ConfirmationModal
        modalSlug={MODAL_SLUG}
        heading="Remove block"
        body="Remove this block from the page?"
        confirmLabel="Remove"
        onConfirm={() => {
          if (lastRow.current !== null) removeFieldRow({ path, rowIndex: lastRow.current })
          closeModal(MODAL_SLUG)
        }}
      />
    </div>
  )
}
