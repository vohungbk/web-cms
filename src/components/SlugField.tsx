'use client'

import { TextField, useDocumentInfo, useField } from '@payloadcms/ui'
import type { TextFieldClientComponent } from 'payload'
import { useEffect } from 'react'

import { normalizeSlugInput } from '@/lib/slug'
import { SLUG_CHANGE_WARNING } from '@/lib/validation/page'

// Slug input that converts uppercase and spaces while the administrator types (CMS-F08-S01 AC02)
// and warns when the slug of a published page changes (CMS-F08-S03 AC01).
export const SlugField: TextFieldClientComponent = (props) => {
  const { path } = props
  const { value, setValue } = useField<string>({ path })
  const { hasPublishedDoc, initialData } = useDocumentInfo()

  useEffect(() => {
    if (typeof value !== 'string') return
    const normalized = normalizeSlugInput(value)
    if (normalized !== value) setValue(normalized)
  }, [value, setValue])

  const changed = hasPublishedDoc && value !== initialData?.slug

  return (
    <>
      <TextField {...props} />
      {changed && (
        <p role="alert" className="field-description" data-testid="slug-change-warning">
          {SLUG_CHANGE_WARNING}
        </p>
      )}
    </>
  )
}
