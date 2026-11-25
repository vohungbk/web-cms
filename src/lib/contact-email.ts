import type { ContactSubmission } from '@/lib/validation/contact'

// The test sender of Resend. It only reaches the owner of the Resend account, so staging and
// production set CONTACT_FROM_EMAIL to an address of a verified domain.
export const DEFAULT_CONTACT_FROM = 'onboarding@resend.dev'

const RESEND_URL = 'https://api.resend.com/emails'
// Long enough for a slow provider, short enough to stay inside a serverless function.
const SEND_TIMEOUT_MS = 8000

export type ContactEmailSettings = {
  apiKey?: string
  to?: string
  from?: string
}

// The subject is one line: control characters, such as a line break, become a space.
const oneLine = (value: string) =>
  value
    .replace(/\p{Cc}+/gu, ' ')
    .trim()
    .slice(0, 100)

/**
 * Sends an accepted message to the owner through Resend (CMS-F09-S06, A1). The email is plain text,
 * so nothing the visitor typed is read as markup, and a reply goes to the visitor. Throws when the
 * settings are missing or the provider refuses. The error holds no key, no address and no message.
 */
export async function sendContactEmail(
  { name, email, message }: ContactSubmission,
  { apiKey, to, from }: ContactEmailSettings,
  send: typeof fetch = fetch,
) {
  if (!apiKey || !to) throw new Error('The email settings are missing.')

  const response = await send(RESEND_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: from || DEFAULT_CONTACT_FROM,
      to: [to],
      reply_to: email,
      subject: `New contact message from ${oneLine(name)}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
    }),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`The email provider answered ${response.status}.`)
}
