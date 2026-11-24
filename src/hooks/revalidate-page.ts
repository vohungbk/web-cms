import { revalidatePath } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { publicPath } from '@/lib/home'

// Outside a Next.js request (scripts, tests) there is no cache to refresh. The route's
// 60 second revalidate still applies.
export function refreshCache(refresh: () => void) {
  try {
    refresh()
  } catch {
    // Nothing to refresh outside a request.
  }
}

// Publishing, unpublishing, editing, renaming and deleting all change the public page and the
// sitemap (CMS-F02 R10). The old slug is refreshed too, so a renamed page stops being served.
export function revalidatePaths(...slugs: Array<string | null | undefined>) {
  refreshCache(() => {
    for (const slug of new Set(slugs)) if (slug) revalidatePath(publicPath(slug))
    revalidatePath('/sitemap.xml')
  })
}

export const revalidateAfterChange: CollectionAfterChangeHook = ({ doc, previousDoc }) => {
  // Draft saves of a page that was never live change nothing public.
  if (doc._status !== 'published' && previousDoc?._status !== 'published') return doc
  revalidatePaths(doc.slug, previousDoc?.slug)
  return doc
}

export const revalidateAfterDelete: CollectionAfterDeleteHook = ({ doc }) => {
  revalidatePaths(doc.slug)
  return doc
}
