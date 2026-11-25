import type { Payload } from 'payload'

import { sendContactEmail } from '@/lib/contact-email'
import { purgeExpiredSubmissions } from '@/lib/contact-retention'
import type { ContactDelivery } from '@/lib/contact-submission'
import type { Env } from '@/lib/env'

// The two ways to deliver an accepted message: save a record (CMS-F09-S07) and send an email
// (CMS-F09-S06). Which of them runs is the delivery mode (R11).
export const createContactDelivery = (
  payload: Payload,
  env: Pick<Env, 'RESEND_API_KEY' | 'CONTACT_TO_EMAIL' | 'CONTACT_FROM_EMAIL'>,
): ContactDelivery => ({
  // The Local API skips access rules: the collection lets nobody but the server create a record.
  store: async (submission) => {
    await payload.create({ collection: 'contactSubmissions', data: submission })
    // Old records go when a new one comes in. A failed clean-up must not fail the visitor.
    await purgeExpiredSubmissions(payload).catch(() =>
      payload.logger.error('Removing expired contact submissions failed.'),
    )
  },
  email: (submission) =>
    sendContactEmail(submission, {
      apiKey: env.RESEND_API_KEY,
      to: env.CONTACT_TO_EMAIL,
      from: env.CONTACT_FROM_EMAIL,
    }),
})
