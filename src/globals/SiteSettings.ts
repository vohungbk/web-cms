import type { GlobalConfig } from 'payload'

import { isAdministrator, roleOf } from '@/access/is-administrator'
import { applyTemplateDefaults } from '@/hooks/apply-template-defaults'
import { rejectWhenLockedByAnother } from '@/hooks/reject-locked-settings'
import { revalidateAfterSettingsChange } from '@/hooks/revalidate-site-settings'
import { customLinkEditor } from '@/lib/rich-text-editor'
import { SECTION_LABELS, SECTION_KEYS, SITE_TEMPLATES, TEMPLATE_DEFAULTS } from '@/lib/sections'
import { SOCIAL_PLATFORMS } from '@/lib/social-platforms'
import {
  validateContactCtaHeading,
  validateContactCtaLabel,
  validateContactCtaText,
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
    read: isAdministrator,
    update: isAdministrator,
  },
  admin: {
    // Editors do not manage settings: the menu entry and the screen are hidden for them.
    hidden: ({ user }) => roleOf(user) !== 'administrator',
    components: {
      elements: {
        beforeDocumentControls: ['/components/DiscardChangesButton#DiscardChangesButton'],
      },
    },
  },
  lockDocuments: { duration: SETTINGS_LOCK_SECONDS },
  hooks: {
    beforeOperation: [rejectWhenLockedByAnother(SETTINGS_LOCK_SECONDS)],
    beforeChange: [applyTemplateDefaults],
    afterChange: [revalidateAfterSettingsChange],
  },
  fields: [
    // PRT-F06: the site type and the sections that show on the site (Q1: a Sections group here).
    {
      name: 'siteTemplate',
      type: 'select',
      label: 'Site template',
      required: true,
      defaultValue: 'business',
      options: [...SITE_TEMPLATES],
      admin: {
        description:
          'Choosing another template resets the section switches below to its defaults, unless you change them in the same save.',
      },
    },
    {
      name: 'sections',
      type: 'group',
      label: 'Sections',
      admin: {
        description:
          'A section that is off is hidden from pages, menu and sitemap. Its content is kept.',
      },
      fields: SECTION_KEYS.map((key) => ({
        name: key,
        type: 'checkbox' as const,
        label: SECTION_LABELS[key],
        defaultValue: TEMPLATE_DEFAULTS.business[key],
      })),
    },
    // PRT-F05-S02: the call to action at the bottom of the pages of a Portfolio site. The button
    // always opens the Contact page. Without a button label the whole band is left out.
    {
      name: 'contactCta',
      type: 'group',
      label: 'Contact call to action',
      admin: {
        description:
          'Shown at the bottom of the pages of a Portfolio site, except the Contact page. Leave the button label empty to hide it.',
      },
      fields: [
        {
          name: 'heading',
          type: 'text',
          label: 'Heading',
          defaultValue: "Let's work together",
          validate: validateContactCtaHeading,
        },
        { name: 'text', type: 'textarea', label: 'Text', validate: validateContactCtaText },
        {
          name: 'buttonLabel',
          type: 'text',
          label: 'Button label',
          defaultValue: 'Contact me',
          validate: validateContactCtaLabel,
        },
      ],
    },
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
      editor: customLinkEditor,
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
