import type { CollectionConfig, TextFieldSingleValidation } from 'payload'

import { isAuthenticated } from '@/access/is-authenticated'
import { revalidateAfterChange, revalidateAfterDelete } from '@/hooks/revalidate-page'
import { SLUG_IN_USE, validateSlugFormat, validateTitle } from '@/lib/validation/page'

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

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
    // Search box in the list searches the title only (CMS-F02 Q3).
    listSearchableFields: ['title'],
    components: {
      edit: { beforeDocumentControls: ['/components/CancelButton#CancelButton'] },
    },
  },
  access: {
    create: isAuthenticated,
    read: isAuthenticated,
    update: isAuthenticated,
    delete: isAuthenticated,
  },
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
    { name: 'slug', type: 'text', required: true, unique: true, validate: validateSlug },
  ],
}
