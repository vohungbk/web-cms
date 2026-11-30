import type { Access } from 'payload'

import { roleOf } from '@/access/is-administrator'

// An administrator sees every user. An editor sees only their own record, which Payload needs for
// the signed-in session and the account page (CMS-F12-S03-AC05). Any other caller sees nothing.
export const readOwnUser: Access = ({ req: { user } }) => {
  const role = roleOf(user)
  if (role === 'administrator') return true
  if (role === 'editor' && user) return { id: { equals: user.id } }
  return false
}
