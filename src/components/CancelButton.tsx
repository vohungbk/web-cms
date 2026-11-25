'use client'

import { Button, useConfig, useDocumentInfo } from '@payloadcms/ui'
import { formatAdminURL } from '@payloadcms/ui/shared'

// Leaves the editor for the list of the same collection (CMS-F02 R8). Payload asks before
// leaving when the form has unsaved changes, so this only has to link back to the list. A screen
// that only reads, such as a contact submission, calls it Back (CMS-F09 Nav-2).
export function CancelButton({ label = 'Cancel' }: { label?: string }) {
  const { config } = useConfig()
  const { collectionSlug } = useDocumentInfo()

  return (
    <Button
      buttonStyle="secondary"
      el="link"
      size="medium"
      to={formatAdminURL({
        adminRoute: config.routes.admin,
        path: `/collections/${collectionSlug}`,
      })}
    >
      {label}
    </Button>
  )
}
