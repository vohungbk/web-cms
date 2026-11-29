import { getPayload } from 'payload'

import { createContactDelivery } from '@/lib/contact-delivery'
import { hashClient, takeContactSlot } from '@/lib/contact-rate-limit'
import { handleContactSubmission, type ContactOutcome } from '@/lib/contact-submission'
import { getEnv } from '@/lib/env'
import config from '@/payload.config'

// Vercel puts the address of the visitor first in x-forwarded-for. Without it, all visitors share
// one counter, which is the safe side for a limit.
const clientAddress = (forwardedFor: string | null) =>
  forwardedFor?.split(',')[0]?.trim() || 'unknown'

/**
 * Runs a contact submission with the real services. The JSON endpoint and the form action of the
 * Contact page both end here, so they follow the same rules (CMS-F09 R5, R6, R11).
 */
export async function processContact(
  input: unknown,
  forwardedFor: string | null,
): Promise<ContactOutcome> {
  const env = getEnv()
  const payload = await getPayload({ config })
  return handleContactSubmission(input, {
    mode: env.CONTACT_DELIVERY_MODE,
    delivery: createContactDelivery(payload, env),
    takeSlot: () =>
      takeContactSlot(payload, hashClient(clientAddress(forwardedFor), env.PAYLOAD_SECRET)),
    log: (message) => payload.logger.error(message),
  })
}
