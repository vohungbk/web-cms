import type { GlobalConfig } from 'payload'

import { isAuthenticated } from '@/access/is-authenticated'
import { rejectWhenLockedByAnother } from '@/hooks/reject-locked-settings'
import { revalidateAfterSettingsChange } from '@/hooks/revalidate-site-settings'
import { validateSiteName, validateTagline } from '@/lib/validation/site-settings'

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
  ],
}
