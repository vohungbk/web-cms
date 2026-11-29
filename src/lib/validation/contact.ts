import { z } from 'zod'

// The rules of the contact form (PUB-F06 Q2): the server checks the same limits as the form.
export const CONTACT_NAME_MAX = 100
export const CONTACT_EMAIL_MAX = 254
export const CONTACT_MESSAGE_MIN = 10
export const CONTACT_MESSAGE_MAX = 2000

// Messages are plain English. The email and the too short message follow the Figma Contact
// frames (PUB-F06-S03); the final copy belongs to PUB-F06.
export const CONTACT_NAME_REQUIRED = 'Please enter your name.'
export const CONTACT_NAME_TOO_LONG = `Name can have at most ${CONTACT_NAME_MAX} characters.`
export const CONTACT_EMAIL_INVALID = 'Enter a valid email address.'
export const CONTACT_EMAIL_TOO_LONG = `Email can have at most ${CONTACT_EMAIL_MAX} characters.`
export const CONTACT_MESSAGE_REQUIRED = 'Please enter a message.'
export const CONTACT_MESSAGE_TOO_SHORT = `Please enter at least ${CONTACT_MESSAGE_MIN} characters.`
export const CONTACT_MESSAGE_TOO_LONG = `Message can have at most ${CONTACT_MESSAGE_MAX} characters.`

// Hidden field of the form. People never fill it, bots often do (CMS-F09 R6).
export const CONTACT_HONEYPOT_FIELD = 'website'

const contactSchema = z.object({
  name: z
    .string(CONTACT_NAME_REQUIRED)
    .trim()
    .min(1, CONTACT_NAME_REQUIRED)
    .max(CONTACT_NAME_MAX, CONTACT_NAME_TOO_LONG),
  email: z
    .string(CONTACT_EMAIL_INVALID)
    .trim()
    .max(CONTACT_EMAIL_MAX, CONTACT_EMAIL_TOO_LONG)
    .pipe(z.email(CONTACT_EMAIL_INVALID)),
  message: z
    .string(CONTACT_MESSAGE_REQUIRED)
    .trim()
    .min(1, CONTACT_MESSAGE_REQUIRED)
    .min(CONTACT_MESSAGE_MIN, CONTACT_MESSAGE_TOO_SHORT)
    .max(CONTACT_MESSAGE_MAX, CONTACT_MESSAGE_TOO_LONG),
})

export type ContactSubmission = z.infer<typeof contactSchema>
export type ContactField = keyof ContactSubmission
export type ContactFieldErrors = Partial<Record<ContactField, string>>

export type ContactValidation =
  { ok: true; data: ContactSubmission } | { ok: false; errors: ContactFieldErrors }

/** Checks name, email and message. An invalid field gets one message; an empty errors list never happens. */
export function validateContact(input: unknown): ContactValidation {
  const result = contactSchema.safeParse(input ?? {})
  if (result.success) return { ok: true, data: result.data }

  const errors: ContactFieldErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0] as ContactField
    errors[field] ??= issue.message
  }
  return { ok: false, errors }
}
