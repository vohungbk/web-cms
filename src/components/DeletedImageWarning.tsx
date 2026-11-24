'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import type { UIFieldClientComponent } from 'payload'

import { IMAGE_DELETED_WARNING } from '@/lib/validation/page-blocks'

type SavedBlock = { id?: string; image?: unknown }

// A saved Image with text block always had an image (it is required), so an empty image on a block
// that is already stored means the file was deleted from Media (CMS-F03 E1). A block that was just
// added is not in the stored data, so it gets no warning. The warning goes once an image is chosen.
export const DeletedImageWarning: UIFieldClientComponent = ({ path }) => {
  const { initialData } = useDocumentInfo()
  const blockPath = path.slice(0, path.lastIndexOf('.'))
  const id = useFormFields(([fields]) => fields[`${blockPath}.id`]?.value)
  const image = useFormFields(([fields]) => fields[`${blockPath}.image`]?.value)

  const saved = (initialData?.layout as SavedBlock[] | undefined)?.find((block) => block.id === id)
  const deleted = saved && !saved.image && !image

  if (!deleted) return null
  return (
    <p role="alert" data-testid="deleted-image-warning" className="field-description">
      {IMAGE_DELETED_WARNING}
    </p>
  )
}
