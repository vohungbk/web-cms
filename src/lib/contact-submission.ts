import {
  CONTACT_HONEYPOT_FIELD,
  validateContact,
  type ContactFieldErrors,
  type ContactSubmission,
} from '@/lib/validation/contact'

export type ContactDeliveryMode = 'email' | 'stored' | 'both'

// The two ways to deliver an accepted message. Sending the email (CMS-F09-S06) and saving the
// record (CMS-F09-S07) plug in here.
export type ContactDelivery = {
  store: (submission: ContactSubmission) => Promise<void>
  email: (submission: ContactSubmission) => Promise<void>
}

export type ContactOutcome =
  | { status: 'accepted' }
  | { status: 'rejected' }
  | { status: 'invalid'; errors: ContactFieldErrors }
  | { status: 'limited' }
  | { status: 'failed' }

type Dependencies = {
  mode: ContactDeliveryMode
  delivery: ContactDelivery
  // Returns false when this visitor used up the limit.
  takeSlot: () => Promise<boolean>
  // Gets a fixed text only: a log line never holds the message, the address or a secret (R10).
  log: (message: string) => void
}

// Any value in the hidden field marks a bot, except an empty text.
const isHoneypotFilled = (input: unknown) => {
  const value = (input as Record<string, unknown> | null)?.[CONTACT_HONEYPOT_FIELD]
  return typeof value === 'string' ? value.trim() !== '' : value != null
}

/**
 * Checks a contact submission on the server (CMS-F09 R5, R6) and, when it is accepted, runs only the
 * delivery path of the configured mode (R11). A refused submission is never delivered or stored.
 * The order is cheap to dear: spam field, field rules, then the rate limit.
 */
export async function handleContactSubmission(
  input: unknown,
  { mode, delivery, takeSlot, log }: Dependencies,
): Promise<ContactOutcome> {
  if (isHoneypotFilled(input)) return { status: 'rejected' }

  const checked = validateContact(input)
  if (!checked.ok) return { status: 'invalid', errors: checked.errors }

  if (!(await takeSlot())) return { status: 'limited' }

  try {
    // Storage comes first, so a message that is saved is never lost to a failed email.
    if (mode !== 'email') await delivery.store(checked.data)
    if (mode !== 'stored') await delivery.email(checked.data)
  } catch {
    log('Contact message delivery failed.')
    return { status: 'failed' }
  }
  return { status: 'accepted' }
}
