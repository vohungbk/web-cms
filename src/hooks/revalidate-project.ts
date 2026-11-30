import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { revalidatePath } from 'next/cache'

import { refreshCache } from '@/hooks/revalidate-page'

// Publishing, unpublishing, editing, renaming and deleting a project change the list, the project
// page, the featured projects on the Home page and the sitemap. The old slug is refreshed too.
function revalidateProjectPaths(...slugs: Array<string | null | undefined>) {
  refreshCache(() => {
    for (const slug of new Set(slugs)) if (slug) revalidatePath(`/projects/${slug}`)
    revalidatePath('/projects')
    revalidatePath('/sitemap.xml')
    revalidatePath('/', 'layout')
  })
}

export const revalidateAfterProjectChange: CollectionAfterChangeHook = ({ doc, previousDoc }) => {
  // Draft saves of a project that was never live change nothing public.
  if (doc._status !== 'published' && previousDoc?._status !== 'published') return doc
  revalidateProjectPaths(doc.slug, previousDoc?.slug)
  return doc
}

export const revalidateAfterProjectDelete: CollectionAfterDeleteHook = ({ doc }) => {
  revalidateProjectPaths(doc.slug)
  return doc
}
