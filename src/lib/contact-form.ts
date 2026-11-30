import type { ContactFieldErrors } from '@/lib/validation/contact'

export type ContactFormValues = { name: string; email: string; message: string }

// Result of sending the form. `limited` is the rate limit (a try-again-later message). `failed`
// covers everything else that is not a field error (spam, delivery, a lost connection): the form
// shows one fixed message and keeps the values, and never says why.
export type ContactFormState = {
  status: 'idle' | 'success' | 'invalid' | 'limited' | 'failed'
  errors: ContactFieldErrors
  values: ContactFormValues
}

export const EMPTY_CONTACT_VALUES: ContactFormValues = { name: '', email: '', message: '' }

export const INITIAL_CONTACT_STATE: ContactFormState = {
  status: 'idle',
  errors: {},
  values: EMPTY_CONTACT_VALUES,
}

// A file or a missing field counts as empty text.
export const formText = (formData: FormData, name: string) => {
  const value = formData.get(name)
  return typeof value === 'string' ? value : ''
}

export const readContactValues = (formData: FormData): ContactFormValues => ({
  name: formText(formData, 'name'),
  email: formText(formData, 'email'),
  message: formText(formData, 'message'),
})
