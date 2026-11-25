import type { CollectionConfig } from 'payload'

import { denyAll } from '@/access/deny-all'
import { isAuthenticated } from '@/access/is-authenticated'
import { storesSubmissions } from '@/lib/contact-submission'
import { getEnv } from '@/lib/env'
import {
  CONTACT_EMAIL_MAX,
  CONTACT_MESSAGE_MAX,
  CONTACT_MESSAGE_MIN,
  CONTACT_NAME_MAX,
} from '@/lib/validation/contact'

// CMS-F09-S07: a message of the contact form that was accepted, when storage is on (Q1, A2). Only
// name, email, message and the created time are kept (E6), so Payload's own timestamps are off and
// there is no updated time. A submission is never edited (R4). Only the server creates one, through
// the Local API, after the checks of POST /api/contact. Administrators read and delete them, at any
// time (S03, Q3); the list is newest first, with a preview of the message (S01), and a record opens
// read-only (S02). Payload provides the empty, loading and error states and the confirmation to
// delete (S12). Records older than 12 months are removed when a new one is stored.
export const ContactSubmissions: CollectionConfig = {
  slug: 'contactSubmissions',
  labels: { singular: 'Contact submission', plural: 'Contact submissions' },
  timestamps: false,
  admin: {
    useAsTitle: 'name',
    // Payload cuts a long message after 100 characters in the list, which is the preview.
    defaultColumns: ['name', 'email', 'createdAt', 'message'],
    // With storage off (email mode) there is nothing to show, so the screens are hidden (S12 AC05).
    hidden: () => !storesSubmissions(getEnv().CONTACT_DELIVERY_MODE),
    components: {
      edit: {
        beforeDocumentControls: [
          { path: '/components/CancelButton#CancelButton', clientProps: { label: 'Back' } },
        ],
      },
    },
  },
  defaultSort: '-createdAt',
  access: {
    create: denyAll,
    read: isAuthenticated,
    update: denyAll,
    delete: isAuthenticated,
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: CONTACT_NAME_MAX },
    { name: 'email', type: 'text', required: true, maxLength: CONTACT_EMAIL_MAX },
    {
      name: 'message',
      type: 'textarea',
      required: true,
      minLength: CONTACT_MESSAGE_MIN,
      maxLength: CONTACT_MESSAGE_MAX,
    },
    {
      name: 'createdAt',
      type: 'date',
      required: true,
      index: true,
      defaultValue: () => new Date().toISOString(),
      admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
  ],
}
