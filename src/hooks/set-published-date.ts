import type { CollectionBeforeChangeHook } from 'payload'

// The date is set to the current date on the first publish (CMS-F04 F7, Q6). A date that is
// already there, typed by the administrator or kept from an earlier publish, is never replaced.
// An API update may send only the status, so the stored document is checked too.
export const setPublishedDate: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  if (data._status === 'published' && !data.publishedAt && !originalDoc?.publishedAt) {
    return { ...data, publishedAt: new Date().toISOString() }
  }
  return data
}
