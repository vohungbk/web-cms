'use client'

import Link from 'next/link'
import { useActionState, useState, type FormEvent } from 'react'

import { sendContact } from '@/app/(frontend)/contact/actions'
import { FormField, TextAreaField } from '@/components/FormField'
import { CONTACT_FORM_COPY as COPY, PRIVACY_PATH } from '@/lib/contact-page'
import { INITIAL_CONTACT_STATE, readContactValues } from '@/lib/contact-form'
import { validateContact, type ContactFieldErrors } from '@/lib/validation/contact'

const PLACEHOLDER = 'placeholder:text-text-400'

// Success alert of the Figma Contact / Success frames: success/50, radius 8, padding 16, gap 12,
// 24 px check icon and 16/26 text in success/700.
function SuccessAlert() {
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-control bg-success-50 p-4 text-success-700"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-6 shrink-0"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="m9 12 2 2 4-4" />
      </svg>
      <p className="text-base leading-[1.625rem]">{COPY.success}</p>
    </div>
  )
}

// Enquiry card of the Figma Contact frames: 32 px padding (24 below 1024 px), 24 px between the
// parts, radius 12. The rules are checked here first and again on the server (PUB-F06-S03 AC07):
// an invalid form shows its errors and is not sent. With no JavaScript the browser posts the form
// to the same server action, so the server rules still apply (S12). `noValidate` keeps the
// browser's own bubbles away so the errors look like the design. The privacy notice is text only,
// with no consent checkbox (PUB-F06 Q3).
export function ContactForm() {
  const [state, formAction] = useActionState(sendContact, INITIAL_CONTACT_STATE)
  const [clientErrors, setClientErrors] = useState<ContactFieldErrors | null>(null)
  const errors = clientErrors ?? state.errors

  const checkBeforeSend = (event: FormEvent<HTMLFormElement>) => {
    const result = validateContact(readContactValues(new FormData(event.currentTarget)))
    if (result.ok) return setClientErrors(null)
    // Stopping the submit also stops the form action, so nothing is sent.
    event.preventDefault()
    setClientErrors(result.errors)
  }

  return (
    <form
      action={formAction}
      onSubmit={checkBeforeSend}
      noValidate
      aria-labelledby="contact-form-heading"
      className="flex flex-col gap-6 rounded-card border border-border-200 bg-surface-50 p-6 desktop:p-8"
    >
      <div className="flex flex-col gap-2">
        <h2 id="contact-form-heading" className="text-2xl leading-[1.9375rem] font-semibold">
          {COPY.heading}
        </h2>
        <p className="text-sm leading-[1.3125rem] text-text-600">{COPY.required}</p>
      </div>
      {state.status === 'success' && <SuccessAlert />}
      <FormField
        name="name"
        type="text"
        label={COPY.nameLabel}
        placeholder={COPY.namePlaceholder}
        autoComplete="name"
        defaultValue={state.values.name}
        error={errors.name}
        required
        className={PLACEHOLDER}
      />
      <FormField
        name="email"
        type="email"
        label={COPY.emailLabel}
        placeholder={COPY.emailPlaceholder}
        autoComplete="email"
        defaultValue={state.values.email}
        error={errors.email}
        required
        className={PLACEHOLDER}
      />
      <TextAreaField
        name="message"
        label={COPY.messageLabel}
        placeholder={COPY.messagePlaceholder}
        defaultValue={state.values.message}
        error={errors.message}
        required
        className={PLACEHOLDER}
      />
      <p className="text-sm leading-[1.3125rem] text-text-600">
        {COPY.privacyBefore}
        <Link href={PRIVACY_PATH} className="text-primary-600 underline">
          {COPY.privacyLink}
        </Link>
        {COPY.privacyAfter}
      </p>
      <button
        type="submit"
        className="inline-flex h-12 items-center self-start rounded-control bg-primary-600 px-6 text-base leading-6 font-semibold text-white hover:bg-primary-700"
      >
        {COPY.send}
      </button>
    </form>
  )
}
