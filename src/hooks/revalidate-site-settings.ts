import { revalidatePath } from 'next/cache'
import type { GlobalAfterChangeHook } from 'payload'

import { refreshCache } from '@/hooks/revalidate-page'

// The header is part of the public layout, so a saved change refreshes every public page
// (CMS-F07 R4, A1).
export const revalidateAfterSettingsChange: GlobalAfterChangeHook = ({ doc }) => {
  refreshCache(() => revalidatePath('/', 'layout'))
  return doc
}
