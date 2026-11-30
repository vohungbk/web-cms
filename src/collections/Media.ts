import path from 'path'
import type { CollectionConfig } from 'payload'

import { canReadMedia } from '@/access/can-read-media'
import { canManageContent } from '@/access/can-manage-content'
import { rejectDisallowedFileType } from '@/hooks/reject-disallowed-file-type'
import { rejectOversizedFile } from '@/hooks/reject-oversized-file'
import { validateAltText } from '@/lib/validation/media-alt-text'
import { ALLOWED_IMAGE_TYPES } from '@/lib/validation/media-file-type'

// Browse (S01), upload (S02), file type check (S03), file size check (S04) and alt text and
// caption (S05), detail navigation (S06) and delete (S07). Payload renames a file whose name is
// already taken, so two uploads with one name never overwrite each other (S10).
export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'createdAt'],
    components: {
      // S03 and S04: check the type and size in the browser too, with the same rules as the server.
      edit: {
        Upload: '/components/MediaUpload#MediaUpload',
        // S06: Cancel and a saved change both lead back to the library.
        beforeDocumentControls: [
          '/components/CancelButton#CancelButton',
          '/components/MediaSaveRedirect#MediaSaveRedirect',
        ],
      },
    },
  },
  access: {
    create: canManageContent,
    // Only the image file is public (CMS-F07 logo); records stay for signed-in administrators.
    read: canReadMedia,
    update: canManageContent,
    // S07: Payload asks for a confirmation before it deletes.
    delete: canManageContent,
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
  fields: [
    // S05: alt text is required (Q2); the same rule runs in the form and on the server.
    { name: 'alt', type: 'text', label: 'Alt text', required: true, validate: validateAltText },
    { name: 'caption', type: 'text', label: 'Caption' },
  ],
}
