import { revalidatePath } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { refreshCache } from '@/hooks/revalidate-page'

// The Services page, Home and Services list blocks all read the same services, so a created,
// edited or deleted service refreshes every public page and the sitemap (CMS-F05 R9, A1,
// PUB-F09-S08-AC04, AC05).
const refreshPublicPages = <T>({ doc }: { doc: T }) => {
  refreshCache(() => {
    revalidatePath('/', 'layout')
    revalidatePath('/sitemap.xml')
  })
  return doc
}

export const revalidateAfterServiceChange: CollectionAfterChangeHook = refreshPublicPages
export const revalidateAfterServiceDelete: CollectionAfterDeleteHook = refreshPublicPages
