import type { CollectionConfig, TextFieldSingleValidation } from 'payload'

import { canManageContent } from '@/access/can-manage-content'
import { PAGE_BLOCKS } from '@/blocks/page-blocks'
import { revalidateAfterChange, revalidateAfterDelete } from '@/hooks/revalidate-page'
import { MAX_BLOCKS } from '@/lib/blocks'
import { previewFor } from '@/lib/preview-item'
import { normalizeSlug } from '@/lib/slug'
import {
  SLUG_IN_USE,
  validateCanonicalUrl,
  validateSeoDescription,
  validateSeoTitle,
  validateSlugFormat,
  validateTitle,
} from '@/lib/validation/page'

// The database unique index still guards against two saves at the same moment.
export const validateSlug: TextFieldSingleValidation = async (value, { id, req }) => {
  const format = validateSlugFormat(value)
  if (format !== true) return format

  const { totalDocs } = await req.payload.count({
    collection: 'pages',
    where: { slug: { equals: value }, ...(id ? { id: { not_equals: id } } : {}) },
    req,
  })
  return totalDocs === 0 ? true : SLUG_IN_USE
}

// A page being edited is locked for other administrators until the editor is idle this long
// (CMS-F02 E2). Payload shows the second administrator a read-only view and rejects their saves.
export const PAGE_LOCK_SECONDS = 5 * 60

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
    // Search box in the list searches the title only (CMS-F02 Q3).
    listSearchableFields: ['title'],
    // CMS-F10: the Preview button of the editor opens the last saved draft in the public layout.
    preview: previewFor('pages'),
    components: {
      edit: {
        beforeDocumentControls: ['/components/CancelButton#CancelButton'],
        // CMS-F10-S06: tells the administrator to save first when there are unsaved edits.
        PreviewButton: '/components/PreviewButtonWithHint#PreviewButtonWithHint',
      },
    },
  },
  access: {
    create: canManageContent,
    read: canManageContent,
    update: canManageContent,
    delete: canManageContent,
  },
  lockDocuments: { duration: PAGE_LOCK_SECONDS },
  hooks: {
    afterChange: [revalidateAfterChange],
    afterDelete: [revalidateAfterDelete],
  },
  // Drafts give the publication state (_status) that later stories publish and unpublish.
  // validate: Save Draft checks the title and slug too (spec R5).
  versions: {
    drafts: { validate: true },
  },
  fields: [
    { name: 'title', type: 'text', required: true, validate: validateTitle },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      validate: validateSlug,
      // Same conversion as the editor, so saves through the API follow the rule too.
      hooks: {
        beforeValidate: [({ value }) => (typeof value === 'string' ? normalizeSlug(value) : value)],
      },
      admin: { components: { Field: '/components/SlugField#SlugField' } },
    },
    // CMS-F06-S08: the first content field that takes media. Payload's picker lists the library
    // and lets the administrator upload in place (S09). Optional, and not shown on the public page.
    { name: 'featuredImage', type: 'upload', relationTo: 'media', label: 'Featured image' },
    // CMS-F03: the page is composed from blocks, added at the end and reordered by the drag handle.
    {
      name: 'layout',
      type: 'blocks',
      label: 'Layout',
      blocks: PAGE_BLOCKS,
      maxRows: MAX_BLOCKS,
      admin: { components: { Field: '/components/LayoutField#LayoutField' } },
    },
    // CMS-F08-S04, S05, S07: all optional. An empty value falls back to the Site Settings default
    // (title, description) or to the own public URL (canonical).
    {
      name: 'seo',
      type: 'group',
      label: 'SEO',
      admin: { description: 'Leave a field empty to use the defaults from Site Settings.' },
      fields: [
        { name: 'title', type: 'text', label: 'SEO title', validate: validateSeoTitle },
        {
          name: 'description',
          type: 'textarea',
          label: 'SEO description',
          validate: validateSeoDescription,
        },
        {
          name: 'canonicalUrl',
          type: 'text',
          label: 'Canonical URL',
          validate: validateCanonicalUrl,
        },
        // CMS-F08-S06: picked from the Media library. If the image is deleted, the link clears
        // itself and the Site Settings default social image is used.
        { name: 'image', type: 'upload', relationTo: 'media', label: 'SEO image' },
      ],
    },
  ],
}
