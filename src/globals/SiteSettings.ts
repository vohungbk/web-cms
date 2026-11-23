import { LinkFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import type { GlobalConfig } from 'payload'

import { isAuthenticated } from '@/access/is-authenticated'
import { rejectWhenLockedByAnother } from '@/hooks/reject-locked-settings'
import { revalidateAfterSettingsChange } from '@/hooks/revalidate-site-settings'
import { SOCIAL_PLATFORMS } from '@/lib/social-platforms'
import {
  validateContactEmail,
  validateContactPhone,
  validateDefaultSeoDescription,
  validateDefaultSeoTitle,
  validateSiteName,
  validateSocialLinkUrl,
  validateTagline,
} from '@/lib/validation/site-settings'

// Settings being edited are locked for other administrators until the editor is idle this long
// (CMS-F07 E3). Payload shows the second administrator a read-only view and rejects their saves.
export const SETTINGS_LOCK_SECONDS = 5 * 60

// One record, so it is a global: it cannot be created or deleted (spec 2.1). Only a signed-in
// administrator reads or writes it (R5); the public site reads it through the Local API.
export const SiteSettings: GlobalConfig = {
  slug: 'siteSettings',
  label: 'Site Settings',
  access: {
    read: isAuthenticated,
    update: isAuthenticated,
  },
  admin: {
    components: {
      elements: {
        beforeDocumentControls: ['/components/DiscardChangesButton#DiscardChangesButton'],
      },
    },
  },
  lockDocuments: { duration: SETTINGS_LOCK_SECONDS },
  hooks: {
    beforeOperation: [rejectWhenLockedByAnother(SETTINGS_LOCK_SECONDS)],
    afterChange: [revalidateAfterSettingsChange],
  },
  fields: [
    {
      name: 'siteName',
      type: 'text',
      label: 'Site name',
      required: true,
      validate: validateSiteName,
    },
    { name: 'tagline', type: 'text', label: 'Tagline', validate: validateTagline },
    // Picked from the Media library (CMS-F06). If the image is deleted, the link clears itself.
    { name: 'logo', type: 'upload', relationTo: 'media', label: 'Logo' },
    // Optional (CMS-F07-S03). Payload runs `validate` in the admin form and again on the server.
    {
      name: 'contactEmail',
      type: 'email',
      label: 'Contact email',
      validate: validateContactEmail,
    },
    { name: 'contactPhone', type: 'text', label: 'Contact phone', validate: validateContactPhone },
    // Footer text and links (CMS-F07-S05). Links are custom URLs only, so the public footer never
    // has to look up a document.
    {
      name: 'footerContent',
      type: 'richText',
      label: 'Footer content',
      editor: lexicalEditor({
        features: ({ defaultFeatures }) => [
          ...defaultFeatures.filter((feature) => feature.key !== 'link'),
          LinkFeature({ enabledCollections: [] }),
        ],
      }),
    },
    // Social links (CMS-F07-S04): add, edit and remove rows in the admin. Each row needs both values.
    {
      name: 'socialLinks',
      type: 'array',
      label: 'Social links',
      labels: { singular: 'Social link', plural: 'Social links' },
      fields: [
        {
          name: 'platform',
          type: 'select',
          label: 'Platform',
          required: true,
          options: SOCIAL_PLATFORMS,
        },
        {
          name: 'url',
          type: 'text',
          label: 'URL',
          required: true,
          validate: validateSocialLinkUrl,
        },
      ],
    },
    // Defaults for pages without their own SEO values (CMS-F07-S06, CMS-F08 R2).
    {
      name: 'defaultSocialImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Default social image',
    },
    {
      name: 'defaultSeoTitle',
      type: 'text',
      label: 'Default SEO title',
      validate: validateDefaultSeoTitle,
    },
    {
      name: 'defaultSeoDescription',
      type: 'textarea',
      label: 'Default SEO description',
      validate: validateDefaultSeoDescription,
    },
  ],
}
