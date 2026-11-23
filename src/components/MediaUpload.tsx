'use client'

import { toast, Upload, useConfig, useDocumentInfo } from '@payloadcms/ui'
import type { ChangeEvent, DragEvent } from 'react'

import { FILE_TOO_LARGE, isWithinSizeLimit } from '@/lib/validation/media-file-size'
import { FILE_TYPE_NOT_ALLOWED, isAllowedMimeType } from '@/lib/validation/media-file-type'

// Payload's own field only filters the file picker. A file chosen with "All files" or dropped on
// the page still goes into the form. This wrapper stops a disallowed or oversized file at once and
// shows the message (CMS-F06-S03 AC05, S04 AC03). The server checks again, so this is for speed only.
export function MediaUpload() {
  const { getEntityConfig } = useConfig()
  const { collectionSlug, initialState } = useDocumentInfo()
  const uploadConfig = collectionSlug ? getEntityConfig({ collectionSlug })?.upload : undefined

  if (!collectionSlug || !uploadConfig) return null

  const reject = (file: File | undefined) => {
    if (!file) return false
    if (!isWithinSizeLimit(file.size)) {
      toast.error(FILE_TOO_LARGE)
      return true
    }
    if (!isAllowedMimeType(file.type)) {
      toast.error(FILE_TYPE_NOT_ALLOWED)
      return true
    }
    return false
  }

  const onChangeCapture = (event: ChangeEvent<HTMLElement>) => {
    const input = event.target as HTMLInputElement
    if (input.type !== 'file' || !reject(input.files?.[0])) return
    event.stopPropagation()
    input.value = ''
  }

  const onDropCapture = (event: DragEvent<HTMLElement>) => {
    if (!reject(event.dataTransfer.files[0])) return
    event.stopPropagation()
    event.preventDefault()
  }

  return (
    <div onChangeCapture={onChangeCapture} onDropCapture={onDropCapture}>
      <Upload
        collectionSlug={collectionSlug}
        initialState={initialState}
        uploadConfig={uploadConfig}
      />
    </div>
  )
}
