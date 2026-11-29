import type { ContactFieldErrors } from '@/lib/validation/contact'

export type ContactFormValues = { name: string; email: string; message: string }

// Result of sending the form. `failed` covers everything that is not a field error (spam, limit,
// delivery); its screen belongs to PUB-F06-S07, so for now the form only keeps the values.
export type ContactFormState = {
  status: 'idle' | 'success' | 'invalid' | 'failed'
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
