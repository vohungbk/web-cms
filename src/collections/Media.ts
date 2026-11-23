import path from 'path'
import type { CollectionConfig } from 'payload'

import { denyAll } from '@/access/deny-all'
import { isAuthenticated } from '@/access/is-authenticated'

// Browse only (CMS-F06-S01). Create, update and delete stay closed until the upload, edit and
// delete stories (S02, S05, S07) add their rules, so no unvalidated file can be stored yet.
export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'createdAt'],
  },
  access: {
    create: denyAll,
    read: isAuthenticated,
    update: denyAll,
    delete: denyAll,
  },
  upload: {
    // Local disk for now. Object storage (Vercel Blob) arrives with the upload story (S02).
    staticDir: path.resolve(process.cwd(), 'media'),
    imageSizes: [{ name: 'thumbnail', width: 320, height: 240, position: 'centre' }],
    adminThumbnail: 'thumbnail',
  },
  fields: [],
}
