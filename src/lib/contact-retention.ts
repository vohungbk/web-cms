import type { Payload } from 'payload'

// A submission is kept for 12 months, and an administrator can delete it at any time (CMS-F09 Q3).
export const CONTACT_RETENTION_MONTHS = 12

/** Deletes the submissions that are older than the retention time. Returns nothing. */
export async function purgeExpiredSubmissions(payload: Payload, now = new Date()) {
  const limit = new Date(now)
  limit.setUTCMonth(limit.getUTCMonth() - CONTACT_RETENTION_MONTHS)

  await payload.delete({
    collection: 'contactSubmissions',
    where: { createdAt: { less_than: limit.toISOString() } },
  })
}
