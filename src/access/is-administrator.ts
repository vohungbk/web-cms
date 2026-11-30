import type { UserRole } from '@/lib/roles'

// Payload reads the user from the database on every request, so a role change applies on the next
// request (CMS-F12-S05). A user with no known role may do nothing.
export const roleOf = (user: unknown): UserRole | null => {
  const role = (user as { role?: unknown } | null | undefined)?.role
  return role === 'administrator' || role === 'editor' ? role : null
}

// Only an administrator may pass: Site Settings, creating and deleting users (CMS-F12-S03).
export const isAdministrator = ({ req: { user } }: { req: { user?: unknown } }): boolean =>
  roleOf(user) === 'administrator'
