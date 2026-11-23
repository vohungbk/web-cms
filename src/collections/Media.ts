import path from 'path'
import type { CollectionConfig } from 'payload'

import { denyAll } from '@/access/deny-all'
import { isAuthenticated } from '@/access/is-authenticated'
import { rejectDisallowedFileType } from '@/hooks/reject-disallowed-file-type'
import { rejectOversizedFile } from '@/hooks/reject-oversized-file'
import { ALLOWED_IMAGE_TYPES } from '@/lib/validation/media-file-type'

// Browse (S01), upload (S02), file type check (S03) and file size check (S04). Update and delete stay closed until
// the edit and delete stories (S05, S07) add their rules.
export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'createdAt'],
    components: {
      // S03 and S04: check the type and size in the browser too, with the same rules as the server.
      edit: { Upload: '/components/MediaUpload#MediaUpload' },
    },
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
    // The types the spec allows (Q1; SVG is not allowed). Payload also checks the content.
    mimeTypes: [...ALLOWED_IMAGE_TYPES],
  },
  hooks: {
    // S04 and S03: reject an oversized, disallowed or disguised file before anything is stored.
    beforeOperation: [rejectOversizedFile, rejectDisallowedFileType],
  },
  fields: [],
}
