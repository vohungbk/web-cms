import { z } from 'zod'

// Messages are Payload i18n keys, so the server shows the same text as the Sign In form.
// For an empty email, Payload's form shows the format message too (spec V1 has one message).
const REQUIRED = 'validation:required'
const EMAIL_INVALID = 'validation:emailAddress'

export const signInSchema = z.object({
  email: z.string(EMAIL_INVALID).trim().pipe(z.email(EMAIL_INVALID)),
  password: z.string(REQUIRED).trim().min(1, REQUIRED),
})

export type SignInFieldError = {
  path: 'email' | 'password'
  messageKey: typeof REQUIRED | typeof EMAIL_INVALID
}

/** Returns one error per invalid field; an empty list means the input is valid. */
export function validateSignIn(input: unknown): SignInFieldError[] {
  const result = signInSchema.safeParse(input ?? {})
  if (result.success) return []

  const errors = new Map<string, SignInFieldError>()
  for (const issue of result.error.issues) {
    const path = issue.path[0]
    if ((path === 'email' || path === 'password') && !errors.has(path)) {
      errors.set(path, { path, messageKey: issue.message as SignInFieldError['messageKey'] })
    }
  }
  return [...errors.values()]
}
