'use client'

import { Button, useDocumentInfo, useForm, useFormModified } from '@payloadcms/ui'

// Throws away unsaved edits and shows the saved values again, without leaving the screen
// (CMS-F07 R2, Nav-2).
export function DiscardChangesButton() {
  const { initialData } = useDocumentInfo()
  const { reset } = useForm()
  const modified = useFormModified()

  return (
    <Button
      buttonStyle="secondary"
      size="medium"
      type="button"
      disabled={!modified}
      onClick={() => reset(initialData)}
    >
      Cancel
    </Button>
  )
}
