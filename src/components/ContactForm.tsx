'use client'

import Link from 'next/link'

import { FormField, TextAreaField } from '@/components/FormField'
import { CONTACT_FORM_COPY as COPY, PRIVACY_PATH } from '@/lib/contact-page'

const PLACEHOLDER = 'placeholder:text-text-400'

// Enquiry card of the Figma Contact frames: 32 px padding (24 below 1024 px), 24 px between the
// parts, radius 12. The form is empty on load. Sending is built in PUB-F06-S03 and S04, so for now
// the submit is stopped: a plain browser submit would put the visitor's name, email and message in
// the address. The privacy notice is text only, with no consent checkbox (PUB-F06 Q3).
export function ContactForm() {
  return (
    <form
      onSubmit={(event) => event.preventDefault()}
      aria-labelledby="contact-form-heading"
      className="flex flex-col gap-6 rounded-card border border-border-200 bg-surface-50 p-6 desktop:p-8"
    >
      <div className="flex flex-col gap-2">
        <h2 id="contact-form-heading" className="text-2xl leading-[1.9375rem] font-semibold">
          {COPY.heading}
        </h2>
        <p className="text-sm leading-[1.3125rem] text-text-600">{COPY.required}</p>
      </div>
      <FormField
        name="name"
        type="text"
        label={COPY.nameLabel}
        placeholder={COPY.namePlaceholder}
        autoComplete="name"
        required
        className={PLACEHOLDER}
      />
      <FormField
        name="email"
        type="email"
        label={COPY.emailLabel}
        placeholder={COPY.emailPlaceholder}
        autoComplete="email"
        required
        className={PLACEHOLDER}
      />
      <TextAreaField
        name="message"
        label={COPY.messageLabel}
        placeholder={COPY.messagePlaceholder}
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
