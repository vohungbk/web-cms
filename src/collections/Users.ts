import type { CollectionBeforeOperationHook, CollectionConfig } from 'payload'
import { ValidationError } from 'payload'

import { isAdministrator, roleOf } from '@/access/is-administrator'
import { readOwnUser } from '@/access/own-user'
import {
  keepLastAdministratorOnDelete,
  keepLastAdministratorOnDemote,
} from '@/hooks/protect-last-administrator'
import { USER_ROLES } from '@/lib/roles'
import { SESSION_LIFETIME_SECONDS } from '@/lib/session'
import { MAX_FAILED_SIGN_INS, SIGN_IN_LOCK_MS } from '@/lib/sign-in-limits'
import { validateSignIn } from '@/lib/validation/sign-in'

// Payload only checks that email and password are present. Check the format too,
// before any lookup, so invalid input never reaches the credential check.
export const validateLoginInput: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation !== 'login') return args

  const errors = validateSignIn((args as { data?: unknown }).data)
  if (errors.length > 0) {
    throw new ValidationError({
      collection: 'users',
      errors: errors.map(({ path, messageKey }) => ({
        path,
        message: req.t(messageKey),
      })),
      req,
    })
  }
  return args
}

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'role'],
    // Editors do not manage users: the menu entry and the screens are not found for them.
    hidden: ({ user }) => roleOf(user) !== 'administrator',
  },
  auth: {
    tokenExpiration: SESSION_LIFETIME_SECONDS,
    maxLoginAttempts: MAX_FAILED_SIGN_INS,
    lockTime: SIGN_IN_LOCK_MS,
  },
  access: {
    // CMS-F12-S03: only an administrator creates or deletes users. An editor reads and updates
    // only their own record (password, account page); they cannot change their role (field access).
    create: isAdministrator,
    read: readOwnUser,
    update: readOwnUser,
    delete: isAdministrator,
  },
  hooks: {
    beforeOperation: [validateLoginInput],
    beforeChange: [keepLastAdministratorOnDemote],
    beforeDelete: [keepLastAdministratorOnDelete],
  },
  fields: [
    // CMS-F12-S01: shown in the Users list. There is no default, so a user is never created with
    // a role nobody chose (CMS-F12-S02-AC04). What each role may do comes with CMS-F12-S03.
    {
      name: 'role',
      type: 'select',
      label: 'Role',
      required: true,
      options: [...USER_ROLES],
      // An editor must not raise their own role.
      access: { create: isAdministrator, update: isAdministrator },
    },
  ],
}
