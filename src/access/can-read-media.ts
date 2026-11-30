import type { Access } from 'payload'

import { canManageContent } from '@/access/can-manage-content'

// The route Payload serves one stored file from. It returns the image bytes only, never the
// record (alt text, caption, other files).
const FILE_ROUTE = /^\/api\/media\/file\/[^/]+$/

// Visitors may open an image file (the logo and later public images). Listing or reading the
// records still needs a signed-in administrator (CMS-F06 S08).
export const canReadMedia: Access = (args) => {
  if (canManageContent(args)) return true

  const url = args.req.url
  if (!url) return false
  try {
    return FILE_ROUTE.test(new URL(url).pathname)
  } catch {
    return false
  }
}
