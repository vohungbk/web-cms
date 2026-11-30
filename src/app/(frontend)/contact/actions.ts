'use server'

import { headers } from 'next/headers'

import { processContact } from '@/lib/contact-handler'
import {
  EMPTY_CONTACT_VALUES,
  formText,
  readContactValues,
  type ContactFormState,
} from '@/lib/contact-form'
import { CONTACT_HONEYPOT_FIELD } from '@/lib/validation/contact'

// Form action of the Contact page (PUB-F06-S03, S04, S12). It also runs when the browser has no
// JavaScript: the form is posted, this checks the rules on the server and the page shows the result.
export async function sendContact(
  _previous: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const values = readContactValues(formData)
  const outcome = await processContact(
    { ...values, [CONTACT_HONEYPOT_FIELD]: formText(formData, CONTACT_HONEYPOT_FIELD) },
    (await headers()).get('x-forwarded-for'),
  )

  switch (outcome.status) {
    case 'accepted':
      return { status: 'success', errors: {}, values: EMPTY_CONTACT_VALUES }
    case 'invalid':
      return { status: 'invalid', errors: outcome.errors, values }
    case 'limited':
      return { status: 'limited', errors: {}, values }
    default:
      return { status: 'failed', errors: {}, values }
  }
}
