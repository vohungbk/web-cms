import type { CollectionConfig, TextFieldSingleValidation } from 'payload'

import { canManageContent } from '@/access/can-manage-content'
import {
  revalidateAfterServiceChange,
  revalidateAfterServiceDelete,
} from '@/hooks/revalidate-services'
import { normalizeSlug } from '@/lib/slug'
import { validateSlugPattern } from '@/lib/validation/page'
import {
  SERVICE_SLUG_IN_USE,
  validateServiceSortOrder,
  validateServiceSummary,
  validateServiceTitle,
} from '@/lib/validation/service'

// The database unique index still guards against two saves at the same moment.
export const validateServiceSlug: TextFieldSingleValidation = async (value, { id, req }) => {
  const format = validateSlugPattern(value)
  if (format !== true) return format

  const { totalDocs } = await req.payload.count({
    collection: 'services',
    where: { slug: { equals: value }, ...(id ? { id: { not_equals: id } } : {}) },
    req,
  })
  return totalDocs === 0 ? true : SERVICE_SLUG_IN_USE
}

// CMS-F05: list (S01), create (S02), edit (S07), delete (S08), public refresh (S09),
// write access (S10) and screen states (S11, provided by Payload). Only signed-in administrators
// read or write (R10); the public site reads through the Local API. There is no draft state
// (Q1) and no trash: a delete is permanent after Payload's confirmation (Q2).
export const Services: CollectionConfig = {
  slug: 'services',
  labels: { singular: 'Service', plural: 'Services' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'isFeatured', 'sortOrder'],
    components: {
      edit: { beforeDocumentControls: ['/components/CancelButton#CancelButton'] },
    },
  },
  // Lowest sort order first. Services with the same number follow the title (Q3, E2).
  defaultSort: ['sortOrder', 'title'],
  access: {
    create: canManageContent,
    read: canManageContent,
    update: canManageContent,
    delete: canManageContent,
  },
  hooks: {
    afterChange: [revalidateAfterServiceChange],
    afterDelete: [revalidateAfterServiceDelete],
  },
  fields: [
    { name: 'title', type: 'text', required: true, validate: validateServiceTitle },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      validate: validateServiceSlug,
      // Same conversion as the editor, so saves through the API follow the rule too.
      hooks: {
        beforeValidate: [({ value }) => (typeof value === 'string' ? normalizeSlug(value) : value)],
      },
      admin: { components: { Field: '/components/SlugField#SlugField' } },
    },
    {
      name: 'summary',
      type: 'textarea',
      required: true,
      validate: validateServiceSummary,
      admin: { description: 'Short description for lists. Up to 300 characters.' },
    },
    { name: 'description', type: 'richText' },
    // CMS-F05-S06: optional, picked from the Media library. If the file is deleted, the link
    // clears itself (database set null) and the service shows without an image (E5).
    { name: 'image', type: 'upload', relationTo: 'media', label: 'Icon or image' },
    {
      name: 'sortOrder',
      type: 'number',
      label: 'Sort order',
      required: true,
      defaultValue: 0,
      validate: validateServiceSortOrder,
      admin: { description: 'Lowest number is shown first.' },
    },
    { name: 'isFeatured', type: 'checkbox', label: 'Featured', defaultValue: false },
  ],
}
