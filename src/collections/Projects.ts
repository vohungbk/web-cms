import type { CollectionConfig, TextFieldSingleValidation } from 'payload'

import { canManageContent } from '@/access/can-manage-content'
import {
  revalidateAfterProjectChange,
  revalidateAfterProjectDelete,
} from '@/hooks/revalidate-project'
import { setPublishedDate } from '@/hooks/set-published-date'
import { normalizeSlug } from '@/lib/slug'
import {
  validateCanonicalUrl,
  validateSeoDescription,
  validateSeoTitle,
  validateSlugPattern,
  validateTitle,
} from '@/lib/validation/page'
import {
  PROJECT_SLUG_IN_USE,
  PROJECT_SUMMARY_MAX,
  validateProjectLink,
  validateProjectSummary,
  validateProjectTechnology,
  validateProjectText,
} from '@/lib/validation/project'

// The database unique index still guards against two saves at the same moment.
export const validateProjectSlug: TextFieldSingleValidation = async (value, { id, req }) => {
  const format = validateSlugPattern(value)
  if (format !== true) return format

  const { totalDocs } = await req.payload.count({
    collection: 'projects',
    where: { slug: { equals: value }, ...(id ? { id: { not_equals: id } } : {}) },
    req,
  })
  return totalDocs === 0 ? true : PROJECT_SLUG_IN_USE
}

// A project being edited is locked for other users until the editor is idle this long.
export const PROJECT_LOCK_SECONDS = 5 * 60

const status = (data: unknown) => (data as { _status?: string } | undefined)?._status

// PRT-F03 and PRT-F04. Administrators and editors manage projects. Drafts give the publication
// state (_status): only published projects are public. The public site reads through the Local API.
export const Projects: CollectionConfig = {
  slug: 'projects',
  labels: { singular: 'Project', plural: 'Projects' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'featured', '_status', 'publishedAt'],
    listSearchableFields: ['title'],
    components: { edit: { beforeDocumentControls: ['/components/CancelButton#CancelButton'] } },
  },
  access: {
    create: canManageContent,
    read: canManageContent,
    update: canManageContent,
    delete: canManageContent,
  },
  lockDocuments: { duration: PROJECT_LOCK_SECONDS },
  hooks: {
    beforeChange: [setPublishedDate],
    afterChange: [revalidateAfterProjectChange],
    afterDelete: [revalidateAfterProjectDelete],
  },
  versions: { drafts: { validate: true } },
  fields: [
    { name: 'title', type: 'text', required: true, validate: validateTitle },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      validate: validateProjectSlug,
      hooks: {
        beforeValidate: [({ value }) => (typeof value === 'string' ? normalizeSlug(value) : value)],
      },
      admin: { components: { Field: '/components/SlugField#SlugField' } },
    },
    {
      name: 'summary',
      type: 'textarea',
      required: true,
      validate: validateProjectSummary,
      admin: {
        description: `Short description for lists. Up to ${PROJECT_SUMMARY_MAX} characters.`,
      },
    },
    // Optional. If the file is deleted from Media, the link clears itself and the card shows no image.
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Cover image',
      admin: {
        description: 'Optional. If the image is deleted from Media, this field is cleared.',
      },
    },
    {
      name: 'featured',
      type: 'checkbox',
      label: 'Featured',
      defaultValue: false,
      admin: { description: 'Featured projects come first and show on the Home page.' },
    },
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      admin: { description: 'Optional. Visitors can filter the projects by category.' },
    },
    {
      name: 'technologies',
      type: 'array',
      label: 'Technologies',
      labels: { singular: 'Technology', plural: 'Technologies' },
      admin: { description: 'Optional. Shown as tags. Visitors can filter by technology.' },
      fields: [{ name: 'name', type: 'text', required: true, validate: validateProjectTechnology }],
    },
    // The case study. The challenge and the solution are required to publish, the outcome is not.
    {
      name: 'challenge',
      type: 'richText',
      validate: (value, { data }) => validateProjectText(value, status(data)),
    },
    {
      name: 'solution',
      type: 'richText',
      validate: (value, { data }) => validateProjectText(value, status(data)),
    },
    { name: 'outcome', type: 'richText', admin: { description: 'Optional.' } },
    {
      name: 'gallery',
      type: 'array',
      label: 'Gallery',
      labels: { singular: 'Image', plural: 'Images' },
      admin: { description: 'Optional. The alt text of each image comes from the Media library.' },
      fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true }],
    },
    {
      name: 'liveUrl',
      type: 'text',
      label: 'Live demo link',
      validate: validateProjectLink,
      admin: { description: 'Optional. Opens in a new tab.' },
    },
    {
      name: 'repositoryUrl',
      type: 'text',
      label: 'Repository link',
      validate: validateProjectLink,
      admin: { description: 'Optional. Opens in a new tab.' },
    },
    // PRT-F04-S08: all optional. An empty value falls back to the title, the summary and the cover
    // image of the project, then to the Site Settings defaults.
    {
      name: 'seo',
      type: 'group',
      label: 'SEO',
      admin: {
        description: 'Leave a field empty to use the title, the summary and the cover image.',
      },
      fields: [
        { name: 'title', type: 'text', label: 'SEO title', validate: validateSeoTitle },
        {
          name: 'description',
          type: 'textarea',
          label: 'SEO description',
          validate: validateSeoDescription,
        },
        { name: 'image', type: 'upload', relationTo: 'media', label: 'SEO image' },
        {
          name: 'canonicalUrl',
          type: 'text',
          label: 'Canonical URL',
          validate: validateCanonicalUrl,
          admin: { description: 'Leave empty to use the public address of the project.' },
        },
      ],
    },
  ],
}
