'use client'

import { PreviewButton, toast, useFormModified } from '@payloadcms/ui'

const UNSAVED_PREVIEW_MESSAGE =
  'You have unsaved changes. The preview shows the last saved draft. Save your changes first.'

// The Preview button of the editor (CMS-F10). The preview always shows the last saved draft, so an
// administrator with unsaved edits is told to save first (S06-AC03). The preview still opens.
// `display: contents` keeps the button where Payload lays it out.
export function PreviewButtonWithHint() {
  const modified = useFormModified()
  return (
    <span
      style={{ display: 'contents' }}
      onClickCapture={() => {
        if (modified) toast.info(UNSAVED_PREVIEW_MESSAGE)
      }}
    >
      <PreviewButton />
    </span>
  )
}
