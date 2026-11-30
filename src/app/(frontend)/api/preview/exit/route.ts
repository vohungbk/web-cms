import { cookies, draftMode } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'

import { PREVIEW_COOKIE, editorPath, parsePreviewItem } from '@/lib/preview-item'

// Close preview (CMS-F10-S05): turns Draft Mode off and returns to the editor of the same item.
// POST, because it changes what the next requests show. 303 makes the browser open the editor
// with GET. Nothing is saved or changed in the content.
export async function POST(request: NextRequest) {
  ;(await draftMode()).disable()
  const store = await cookies()
  const item = parsePreviewItem(store.get(PREVIEW_COOKIE)?.value)
  store.delete(PREVIEW_COOKIE)
  return NextResponse.redirect(new URL(item ? editorPath(item) : '/admin', request.url), 303)
}
