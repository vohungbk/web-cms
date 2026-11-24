import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { revalidatePath } from 'next/cache'

import { refreshCache } from '@/hooks/revalidate-page'

// Publishing, unpublishing, editing, renaming and deleting a post all change the Blog, the post
// page and the sitemap (CMS-F04 R9, A1). The old slug is refreshed too. Pages with a Featured posts
// block show the latest posts, so the whole public layout is refreshed (CMS-F03-S06).
function revalidatePostPaths(...slugs: Array<string | null | undefined>) {
  refreshCache(() => {
    for (const slug of new Set(slugs)) if (slug) revalidatePath(`/blog/${slug}`)
    revalidatePath('/blog')
    revalidatePath('/sitemap.xml')
    revalidatePath('/', 'layout')
  })
}

export const revalidateAfterPostChange: CollectionAfterChangeHook = ({ doc, previousDoc }) => {
  // Draft saves of a post that was never live change nothing public.
  if (doc._status !== 'published' && previousDoc?._status !== 'published') return doc
  revalidatePostPaths(doc.slug, previousDoc?.slug)
  return doc
}

export const revalidateAfterPostDelete: CollectionAfterDeleteHook = ({ doc }) => {
  revalidatePostPaths(doc.slug)
  return doc
}
