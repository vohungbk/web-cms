import { createHmac } from 'node:crypto'
import type { Payload } from 'payload'

// 5 submissions per visitor per hour (PUB-F06 Q4). Identical repeats count like any other.
export const CONTACT_LIMIT = 5
export const CONTACT_WINDOW_MS = 60 * 60 * 1000

/** A keyed hash of the address: enough to count a visitor, and not the address itself. */
export const hashClient = (address: string, secret: string) =>
  createHmac('sha256', secret).update(address).digest('hex')

/**
 * Takes one slot of the hour for this visitor. Returns false when the limit is used up.
 * The row is written first and counted after, so requests that arrive together see each other.
 * A refused request gives its row back, so a blocked visitor does not extend their own block.
 */
export async function takeContactSlot(payload: Payload, clientHash: string, now = new Date()) {
  const since = new Date(now.getTime() - CONTACT_WINDOW_MS).toISOString()
  await payload.delete({
    collection: 'contactRateLimits',
    where: { createdAt: { less_than: since } },
  })

  const row = await payload.create({ collection: 'contactRateLimits', data: { clientHash } })
  const { totalDocs } = await payload.count({
    collection: 'contactRateLimits',
    where: { clientHash: { equals: clientHash }, createdAt: { greater_than_equal: since } },
  })
  if (totalDocs <= CONTACT_LIMIT) return true

  await payload.delete({ collection: 'contactRateLimits', id: row.id })
  return false
}
