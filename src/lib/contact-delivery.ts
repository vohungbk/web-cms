import type { ContactDelivery } from '@/lib/contact-submission'

// Placeholder until the two paths exist: sending the email is CMS-F09-S06 and saving the record is
// CMS-F09-S07. Until then an accepted message is not delivered, so the visitor gets the generic
// error and nothing is lost silently.
const notSetUp = async () => {
  throw new Error('This delivery path is not set up yet.')
}

export const contactDelivery: ContactDelivery = { store: notSetUp, email: notSetUp }
