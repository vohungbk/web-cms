// Roles of a CMS user (CMS-F12 Q1). An Editor manages content and media but not settings or users.
// This file has no imports, so collections, hooks and access rules can share it without a cycle.
export const USER_ROLES = [
  { label: 'Administrator', value: 'administrator' },
  { label: 'Editor', value: 'editor' },
] as const

export type UserRole = (typeof USER_ROLES)[number]['value']

// Users created before roles existed were all administrators, so they keep that role.
export const DEFAULT_USER_ROLE: UserRole = 'administrator'
