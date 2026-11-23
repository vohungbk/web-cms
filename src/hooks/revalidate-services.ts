import { revalidatePath } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { refreshCache } from '@/hooks/revalidate-page'

// The Services page, Home and Services list blocks all read the same services, so a created,
// edited or deleted service refreshes every public page (CMS-F05 R9, A1).
const refreshPublicPages = <T>({ doc }: { doc: T }) => {
  refreshCache(() => revalidatePath('/', 'layout'))
  return doc
}

export const revalidateAfterServiceChange: CollectionAfterChangeHook = refreshPublicPages
export const revalidateAfterServiceDelete: CollectionAfterDeleteHook = refreshPublicPages
