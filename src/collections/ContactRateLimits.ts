import type { CollectionConfig } from 'payload'

import { denyAll } from '@/access/deny-all'

// Counts contact form requests per visitor for the rate limit (CMS-F09 R6, E4). A row holds only a
// keyed hash of the address, never the address itself, and is removed once the window has passed.
// Nobody reads or writes it through the API or the admin: the server uses the Local API.
export const ContactRateLimits: CollectionConfig = {
  slug: 'contactRateLimits',
  admin: { hidden: true },
  access: {
    create: denyAll,
    read: denyAll,
    update: denyAll,
    delete: denyAll,
  },
  fields: [{ name: 'clientHash', type: 'text', required: true, index: true }],
}
