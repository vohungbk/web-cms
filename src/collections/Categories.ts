import type { CollectionConfig, TextFieldSingleValidation } from 'payload'

import { canManageContent } from '@/access/can-manage-content'
import { normalizeSlug } from '@/lib/slug'
import { CATEGORY_SLUG_IN_USE, validateCategoryName } from '@/lib/validation/category'
import { validateSlugPattern } from '@/lib/validation/page'

// Format only: a category has no public URL yet (CMS-F11 OOS-1), so no reserved words.
// The database unique index still guards against two saves at the same moment.
export const validateCategorySlug: TextFieldSingleValidation = async (value, { id, req }) => {
  const format = validateSlugPattern(value)
  if (format !== true) return format

  const { totalDocs } = await req.payload.count({
    collection: 'categories',
    where: { slug: { equals: value }, ...(id ? { id: { not_equals: id } } : {}) },
    req,
  })
  return totalDocs === 0 ? true : CATEGORY_SLUG_IN_USE
}

// CMS-F11: list (S01), create (S02), validation (S03) and screen states (S06, provided by
// Payload). Categories only, no tags (Q1). Only signed-in administrators read or write.
// Assigning to posts and delete rules belong to CMS-F11-S04 and S05.
export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Category', plural: 'Categories' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug'],
    components: {
      edit: { beforeDocumentControls: ['/components/CancelButton#CancelButton'] },
    },
  },
  defaultSort: 'name',
  access: {
    create: canManageContent,
    read: canManageContent,
    update: canManageContent,
    delete: canManageContent,
  },
  fields: [
    { name: 'name', type: 'text', required: true, validate: validateCategoryName },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      validate: validateCategorySlug,
      // Same conversion as the editor, so saves through the API follow the rule too.
      hooks: {
        beforeValidate: [({ value }) => (typeof value === 'string' ? normalizeSlug(value) : value)],
      },
      admin: { components: { Field: '/components/SlugField#SlugField' } },
    },
  ],
}
