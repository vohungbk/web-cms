import type { CollectionBeforeOperationHook, CollectionConfig } from 'payload'
import { ValidationError } from 'payload'

import { isAuthenticated } from '@/access/is-authenticated'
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
  },
  auth: {
    tokenExpiration: SESSION_LIFETIME_SECONDS,
    maxLoginAttempts: MAX_FAILED_SIGN_INS,
    lockTime: SIGN_IN_LOCK_MS,
  },
  access: {
    create: isAuthenticated,
    read: isAuthenticated,
    update: isAuthenticated,
    delete: isAuthenticated,
  },
  hooks: {
    beforeOperation: [validateLoginInput],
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
    },
  ],
}
