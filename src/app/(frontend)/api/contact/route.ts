import { getPayload } from 'payload'

import { createContactDelivery } from '@/lib/contact-delivery'
import { hashClient, takeContactSlot } from '@/lib/contact-rate-limit'
import { handleContactSubmission } from '@/lib/contact-submission'
import { getEnv } from '@/lib/env'
import config from '@/payload.config'

// The largest body the endpoint reads. A full message is at most 2000 characters (8 KB in the
// widest encoding), so anything bigger is not a contact message (CMS-F09 E5).
const MAX_BODY_BYTES = 16 * 1024

// Copy of the spec until PUB-F06 confirms the final wording (PUB-F06 Q5).
const GENERIC_ERROR = 'Sorry, we could not send your message. Please try again.'
const LIMIT_ERROR = 'Too many messages. Please try again later.'

const fail = (status: number, error: string) => Response.json({ ok: false, error }, { status })

// Vercel puts the address of the visitor first in this header. Without it, all visitors share one
// counter, which is the safe side for a limit.
const clientAddress = (request: Request) =>
  request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'

async function readJson(request: Request): Promise<unknown | undefined> {
  const text = await request.text()
  // The header can be missing or wrong, so the size is measured again on what was read.
  if (Buffer.byteLength(text) > MAX_BODY_BYTES) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return {}
  }
}

// Public endpoint of the contact form (CMS-F09-S04, S05, S10, S11). It reads no cookie and uses no
// session, so a request from another site changes nothing for a signed-in administrator.
export async function POST(request: Request) {
  const declared = Number(request.headers.get('content-length') ?? 0)
  if (declared > MAX_BODY_BYTES) return fail(413, GENERIC_ERROR)

  const input = await readJson(request)
  if (input === undefined) return fail(413, GENERIC_ERROR)

  const env = getEnv()
  const payload = await getPayload({ config })
  const outcome = await handleContactSubmission(input, {
    mode: env.CONTACT_DELIVERY_MODE,
    delivery: createContactDelivery(payload, env),
    takeSlot: () =>
      takeContactSlot(payload, hashClient(clientAddress(request), env.PAYLOAD_SECRET)),
    log: (message) => payload.logger.error(message),
  })

  switch (outcome.status) {
    case 'accepted':
      return Response.json({ ok: true })
    case 'invalid':
      return Response.json({ ok: false, errors: outcome.errors }, { status: 400 })
    case 'limited':
      return fail(429, LIMIT_ERROR)
    case 'rejected':
      // The same text as any other failure, so a bot learns nothing from the answer.
      return fail(400, GENERIC_ERROR)
    case 'failed':
      return fail(500, GENERIC_ERROR)
  }
}
