'use client'

import Link from 'next/link'
import { useActionState, useState, type FormEvent } from 'react'

import { sendContact } from '@/app/(frontend)/contact/actions'
import { FormField, TextAreaField } from '@/components/FormField'
import { CONTACT_FORM_COPY as COPY, PRIVACY_PATH } from '@/lib/contact-page'
import { INITIAL_CONTACT_STATE, readContactValues, type ContactFormState } from '@/lib/contact-form'
import { CONTACT_HONEYPOT_FIELD, validateContact } from '@/lib/validation/contact'

const PLACEHOLDER = 'placeholder:text-text-400'

// Alert of the Figma Contact / Success and Failure frames: radius 8, padding 16, gap 12, 24 px icon
// and 16/26 text. Success is success/50 with success/700, failure is error/50 with error/700. The
// failure text is fixed copy: it never shows what went wrong (PUB-F06-S07 AC06).
const ALERT_TONES = {
  success: {
    role: 'status',
    style: 'bg-success-50 text-success-700',
    icon: <path d="m9 12 2 2 4-4" />,
  },
  failure: {
    role: 'alert',
    style: 'bg-error-50 text-error-700',
    icon: (
      <>
        <line x1="12" x2="12" y1="8" y2="12" />
        <line x1="12" x2="12.01" y1="16" y2="16" />
      </>
    ),
  },
} as const

function Alert({ tone, children }: { tone: keyof typeof ALERT_TONES; children: string }) {
  const { role, style, icon } = ALERT_TONES[tone]
  return (
    <div role={role} className={`flex items-center gap-3 rounded-control p-4 ${style}`}>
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
        {icon}
      </svg>
      <p className="text-base leading-[1.625rem]">{children}</p>
    </div>
  )
}

// Enquiry card of the Figma Contact frames: 32 px padding (24 below 1024 px), 24 px between the
// parts, radius 12. With JavaScript the form sends itself: it checks the rules first (the server
// checks them again, PUB-F06-S03 AC07), then calls the server action inside try/catch, so a lost
// connection ends in the failure alert and the values stay, instead of the error page (S07). While
// it sends, Send is disabled and a second submit is ignored (S05). Without JavaScript, or before
// it loads, the browser posts the form to the same action and the page shows the result (S12).
// `noValidate` keeps the browser's own bubbles away so the errors look like the design. The privacy
// notice is text only, with no consent checkbox (PUB-F06 Q3).
export function ContactForm() {
  const [serverState, formAction] = useActionState(sendContact, INITIAL_CONTACT_STATE)
  const [clientState, setClientState] = useState<ContactFormState | null>(null)
  const [sending, setSending] = useState(false)
  // A new key empties the fields after a sent message.
  const [formKey, setFormKey] = useState(0)
  const state = clientState ?? serverState

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (sending) return
    const formData = new FormData(event.currentTarget)
    const values = readContactValues(formData)
    const checked = validateContact(values)
    if (!checked.ok) {
      setClientState({ status: 'invalid', errors: checked.errors, values })
      return
    }

    setSending(true)
    let result: ContactFormState
    try {
      result = await sendContact(INITIAL_CONTACT_STATE, formData)
    } catch {
      result = { status: 'failed', errors: {}, values }
    }
    setSending(false)
    setClientState(result)
    if (result.status === 'success') setFormKey((key) => key + 1)
  }

  const label = sending
    ? COPY.sending
    : state.status === 'failed' || state.status === 'limited'
      ? COPY.retry
      : COPY.send

  return (
    <form
      key={formKey}
      action={formAction}
      onSubmit={send}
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
      {!sending && state.status === 'success' && <Alert tone="success">{COPY.success}</Alert>}
      {!sending && state.status === 'limited' && <Alert tone="failure">{COPY.limited}</Alert>}
      {!sending && state.status === 'failed' && <Alert tone="failure">{COPY.failure}</Alert>}
      <FormField
        name="name"
        type="text"
        label={COPY.nameLabel}
        placeholder={COPY.namePlaceholder}
        autoComplete="name"
        defaultValue={state.values.name}
        error={state.errors.name}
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
        error={state.errors.email}
        required
        className={PLACEHOLDER}
      />
      <TextAreaField
        name="message"
        label={COPY.messageLabel}
        placeholder={COPY.messagePlaceholder}
        defaultValue={state.values.message}
        error={state.errors.message}
        required
        className={PLACEHOLDER}
      />
      {/* Honeypot (PUB-F06-S08): zero size, out of the tab order and hidden from assistive tech.
          People never fill it, bots often do, and the server then rejects the message silently. */}
      <div aria-hidden="true" className="absolute h-0 w-0 overflow-hidden opacity-0">
        <input
          type="text"
          name={CONTACT_HONEYPOT_FIELD}
          tabIndex={-1}
          autoComplete="off"
          className="h-0 w-0"
        />
      </div>
      <p className="text-sm leading-[1.3125rem] text-text-600">
        {COPY.privacyBefore}
        <Link href={PRIVACY_PATH} className="text-primary-600 underline">
          {COPY.privacyLink}
        </Link>
        {COPY.privacyAfter}
      </p>
      <button
        type="submit"
        disabled={sending}
        className={`inline-flex h-12 items-center self-start rounded-control px-6 text-base leading-6 font-semibold ${
          sending
            ? 'gap-2 bg-border-200 text-text-600'
            : 'bg-primary-600 text-white hover:bg-primary-700'
        }`}
      >
        {sending && (
          <span
            aria-hidden="true"
            className="size-4.5 animate-spin rounded-full border-2 border-text-600 border-t-transparent motion-reduce:animate-none"
          />
        )}
        {label}
      </button>
    </form>
  )
}
