'use client'

import { useConfig, useDocumentEvents, useDocumentInfo } from '@payloadcms/ui'
import { formatAdminURL } from '@payloadcms/ui/shared'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

// After a saved change on Media Detail, go back to the Media Library (CMS-F06 Nav-2).
// Creating a file is not affected: it still opens the new file's detail.
export function MediaSaveRedirect() {
  const router = useRouter()
  const { config } = useConfig()
  const { collectionSlug } = useDocumentInfo()
  const { mostRecentUpdate } = useDocumentEvents()
  // An update reported before this page opened belongs to an earlier visit, so ignore it.
  const seen = useRef(mostRecentUpdate)

  useEffect(() => {
    if (mostRecentUpdate === seen.current) return
    seen.current = mostRecentUpdate
    if (mostRecentUpdate?.operation !== 'update' || mostRecentUpdate.entitySlug !== collectionSlug)
      return

    router.push(
      formatAdminURL({ adminRoute: config.routes.admin, path: `/collections/${collectionSlug}` }),
    )
  }, [mostRecentUpdate, router, config, collectionSlug])

  return null
}
