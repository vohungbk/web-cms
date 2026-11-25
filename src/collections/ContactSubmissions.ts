import type { CollectionConfig } from 'payload'

import { denyAll } from '@/access/deny-all'
import { isAuthenticated } from '@/access/is-authenticated'
import {
  CONTACT_EMAIL_MAX,
  CONTACT_MESSAGE_MAX,
  CONTACT_MESSAGE_MIN,
  CONTACT_NAME_MAX,
} from '@/lib/validation/contact'

// CMS-F09-S07: a message of the contact form that was accepted, when storage is on (Q1, A2). Only
// name, email, message and the created time are kept (E6), so Payload's own timestamps are off and
// there is no updated time. A submission is never edited (R4). Only the server creates one, through
// the Local API, after the checks of POST /api/contact. Administrators read them; deleting comes
// with the Submissions screens (CMS-F09-S03).
export const ContactSubmissions: CollectionConfig = {
  slug: 'contactSubmissions',
  labels: { singular: 'Contact submission', plural: 'Contact submissions' },
  timestamps: false,
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'createdAt'],
  },
  defaultSort: '-createdAt',
  access: {
    create: denyAll,
    read: isAuthenticated,
    update: denyAll,
    delete: denyAll,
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
