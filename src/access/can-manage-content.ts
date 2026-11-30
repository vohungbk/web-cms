import { roleOf } from '@/access/is-administrator'

// An administrator or an editor may manage content and media (CMS-F12-S03, spec Q1).
export const canManageContent = ({ req: { user } }: { req: { user?: unknown } }): boolean =>
  roleOf(user) !== null
