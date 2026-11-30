import { revalidatePath } from 'next/cache'
import type { GlobalAfterChangeHook } from 'payload'

import { refreshCache } from '@/hooks/revalidate-page'

// The header is part of the public layout, so a saved change refreshes every public page
// (CMS-F07 R4, A1). It also refreshes the sitemap, which follows the Sections switches (PRT-F06-S04).
export const revalidateAfterSettingsChange: GlobalAfterChangeHook = ({ doc }) => {
  refreshCache(() => {
    revalidatePath('/', 'layout')
    // The sitemap lists only the sections that are on.
    revalidatePath('/sitemap.xml')
  })
  return doc
}
