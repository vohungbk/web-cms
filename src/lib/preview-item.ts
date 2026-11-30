import { z } from 'zod'

// Draft preview (CMS-F10). This file has no Next.js imports, so the Payload config can use it.

// Collections that have a Preview button.
export const PREVIEW_COLLECTIONS = ['pages', 'posts'] as const

// The item the administrator is previewing. It is also what the Close button returns to.
export const previewItemSchema = z.object({
  collection: z.enum(PREVIEW_COLLECTIONS),
  id: z.string().regex(/^\d+$/),
})
export type PreviewItem = z.infer<typeof previewItemSchema>

// Remembers the previewed item next to the Next.js Draft Mode cookie.
export const PREVIEW_COOKIE = 'preview-item'

export const PREVIEW_PATH = '/api/preview'
export const PREVIEW_EXIT_PATH = '/api/preview/exit'
export const SIGN_IN_PATH = '/admin/login'

export const formatPreviewItem = (item: PreviewItem) => `${item.collection}:${item.id}`

// A cookie that is missing or was changed by hand is not a preview item.
export function parsePreviewItem(value: string | undefined): PreviewItem | null {
  const [collection, id] = (value ?? '').split(':')
  const parsed = previewItemSchema.safeParse({ collection, id })
  return parsed.success ? parsed.data : null
}

// For `admin.preview`: the address the Preview button of the editor opens. A document that is not
// saved yet has no id and so no preview (no button).
export const previewFor = (collection: PreviewItem['collection']) => (doc: { id?: unknown }) =>
  doc.id ? `${PREVIEW_PATH}?collection=${collection}&id=${String(doc.id)}` : null

// The editor of the item, for the Close button (CMS-F10 Nav-2).
export const editorPath = (item: PreviewItem) => `/admin/collections/${item.collection}/${item.id}`
