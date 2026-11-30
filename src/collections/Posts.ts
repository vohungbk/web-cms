import type { CollectionConfig, TextFieldSingleValidation } from 'payload'

import { canManageContent } from '@/access/can-manage-content'
import { revalidateAfterPostChange, revalidateAfterPostDelete } from '@/hooks/revalidate-post'
import { setPublishedDate } from '@/hooks/set-published-date'
import { previewFor } from '@/lib/preview-item'
import { normalizeSlug } from '@/lib/slug'
import {
  validateCanonicalUrl,
  validateSeoDescription,
  validateSeoTitle,
  validateSlugPattern,
  validateTitle,
} from '@/lib/validation/page'
import {
  POST_EXCERPT_MAX,
  POST_SLUG_IN_USE,
  validatePostAuthor,
  validatePostContent,
  validatePostExcerpt,
} from '@/lib/validation/post'

// The database unique index still guards against two saves at the same moment.
// Reserved words and the final slug rules belong to CMS-F04-S03.
export const validatePostSlug: TextFieldSingleValidation = async (value, { id, req }) => {
  const format = validateSlugPattern(value)
  if (format !== true) return format

  const { totalDocs } = await req.payload.count({
    collection: 'posts',
    where: { slug: { equals: value }, ...(id ? { id: { not_equals: id } } : {}) },
    req,
  })
  return totalDocs === 0 ? true : POST_SLUG_IN_USE
}

// A post being edited is locked for other administrators until the editor is idle this long
// (CMS-F04 E4). Payload shows the second administrator a read-only view and rejects their saves.
export const POST_LOCK_SECONDS = 5 * 60

// CMS-F04: list (S01), create draft (S02), image and author (S05), publication date (S06), edit (S07),
// publish and unpublish (S08, S09, from Payload's own buttons), delete (S10),
// write access (S11), concurrent edits (S12) and screen states (S13, provided by Payload).
// Only signed-in administrators read or write (R10). Delete is permanent, with no trash (Q2).
export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Post', plural: 'Posts' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'publishedAt'],
    // Search box in the list searches the title only (Q3).
    listSearchableFields: ['title'],
    // CMS-F10: the Preview button of the editor opens the last saved draft in the public layout.
    preview: previewFor('posts'),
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
  lockDocuments: { duration: POST_LOCK_SECONDS },
  hooks: {
    beforeChange: [setPublishedDate],
    afterChange: [revalidateAfterPostChange],
    afterDelete: [revalidateAfterPostDelete],
  },
  // Drafts give the publication state (_status) that the list filters on.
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
      validate: validatePostSlug,
      // Same conversion as the editor, so saves through the API follow the rule too.
      hooks: {
        beforeValidate: [({ value }) => (typeof value === 'string' ? normalizeSlug(value) : value)],
      },
      admin: { components: { Field: '/components/SlugField#SlugField' } },
    },
    {
      name: 'excerpt',
      type: 'textarea',
      required: true,
      validate: validatePostExcerpt,
      admin: { description: `Short summary. Up to ${POST_EXCERPT_MAX} characters.` },
    },
    // Required only when the post is published (V4); a draft may be empty.
    {
      name: 'content',
      type: 'richText',
      validate: (value, { data }) =>
        validatePostContent(value, (data as { _status?: string })?._status),
    },
    // CMS-F04-S05: optional, picked from the Media library. If the file is deleted, the link
    // clears itself (database set null) and the post shows without an image (E2).
    {
      name: 'featuredImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Featured image',
      admin: {
        description: 'Optional. If the image is deleted from Media, this field is cleared.',
      },
    },
    { name: 'author', type: 'text', validate: validatePostAuthor },
    // CMS-F11-S04: zero, one or many categories (Q1). Optional, so a post saves without any.
    // Deleting a category removes it from its posts and keeps the posts (CMS-F11-S05 E2): the
    // relation rows are deleted with the category by the database (on delete cascade).
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      admin: { description: 'Optional. A post can have no category, one or many.' },
    },
    // Set on first publish and editable (F7, Q6). A post that was never published has no date, so
    // the field stays hidden until there is one (S06 AC04).
    {
      name: 'publishedAt',
      type: 'date',
      label: 'Published date',
      admin: { condition: (data) => Boolean(data?.publishedAt) },
    },
    // PUB-F05-S07: all optional. An empty value falls back to the title, the excerpt and the
    // featured image of the post, then to the Site Settings defaults. The canonical URL belongs to
    // PUB-F09.
    {
      name: 'seo',
      type: 'group',
      label: 'SEO',
      admin: {
        description: 'Leave a field empty to use the title, the excerpt and the featured image.',
      },
      fields: [
        { name: 'title', type: 'text', label: 'SEO title', validate: validateSeoTitle },
        {
          name: 'description',
          type: 'textarea',
          label: 'SEO description',
          validate: validateSeoDescription,
        },
        // If the image is deleted from Media, the link clears itself and the next fallback is used.
        { name: 'image', type: 'upload', relationTo: 'media', label: 'SEO image' },
        {
          name: 'canonicalUrl',
          type: 'text',
          label: 'Canonical URL',
          validate: validateCanonicalUrl,
          admin: { description: 'Leave empty to use the public address of the post.' },
        },
      ],
    },
  ],
}
