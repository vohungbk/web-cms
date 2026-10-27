import type { CollectionConfig } from 'payload'

import { isAuthenticated } from '@/access/is-authenticated'

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
    // Search box in the list searches the title only (CMS-F02 Q3).
    listSearchableFields: ['title'],
  },
  access: {
    create: isAuthenticated,
    read: isAuthenticated,
    update: isAuthenticated,
    delete: isAuthenticated,
  },
  // Drafts give the publication state (_status) that later stories publish and unpublish.
  versions: {
    drafts: true,
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true },
  ],
}
