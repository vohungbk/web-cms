import type { CollectionBeforeOperationHook, CollectionConfig } from 'payload'
import { ValidationError } from 'payload'

import { isAuthenticated } from '@/access/is-authenticated'
import { SESSION_LIFETIME_SECONDS } from '@/lib/session'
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
  },
  auth: {
    tokenExpiration: SESSION_LIFETIME_SECONDS,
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
  fields: [],
}
