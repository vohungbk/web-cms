import path from 'path'
import type { CollectionConfig } from 'payload'

import { denyAll } from '@/access/deny-all'
import { isAuthenticated } from '@/access/is-authenticated'

// Browse (S01) and upload (S02). Update and delete stay closed until the edit and delete
// stories (S05, S07) add their rules.
export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'createdAt'],
  },
  access: {
    create: isAuthenticated,
    read: isAuthenticated,
    update: denyAll,
    delete: denyAll,
  },
  upload: {
    // Local disk, used only when no Vercel Blob token is set (see payload.config.ts).
    staticDir: path.resolve(process.cwd(), 'media'),
    imageSizes: [{ name: 'thumbnail', width: 320, height: 240, position: 'centre' }],
    adminThumbnail: 'thumbnail',
    // The types the spec allows (Q1; SVG is not allowed). S03 adds the rejection behavior.
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'],
  },
  fields: [],
}
