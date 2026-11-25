import type { Payload } from 'payload'
import { describe, expect, it } from 'vitest'

import {
  CONTACT_LIMIT,
  CONTACT_WINDOW_MS,
  hashClient,
  takeContactSlot,
} from '@/lib/contact-rate-limit'

type Row = { id: number; clientHash: string; createdAt: string }
type Where = {
  clientHash?: { equals: string }
  createdAt?: { less_than?: string; greater_than_equal?: string }
}

// A small stand-in for the Local API that understands the three calls the limiter makes. The query
// against the real database is covered by the end-to-end spec.
function fakePayload(clock: { now: Date }) {
  const rows: Row[] = []
  let nextId = 1
  const matches = (row: Row, where: Where = {}) =>
    (!where.clientHash || row.clientHash === where.clientHash.equals) &&
    (!where.createdAt?.less_than || row.createdAt < where.createdAt.less_than) &&
    (!where.createdAt?.greater_than_equal || row.createdAt >= where.createdAt.greater_than_equal)

  const payload = {
    create: async ({ data }: { data: { clientHash: string } }) => {
      const row = { id: nextId++, clientHash: data.clientHash, createdAt: clock.now.toISOString() }
      rows.push(row)
      return row
    },
    count: async ({ where }: { where: Where }) => ({
      totalDocs: rows.filter((row) => matches(row, where)).length,
    }),
    delete: async ({ id, where }: { id?: number; where?: Where }) => {
      for (const row of [...rows]) {
        if ((id !== undefined && row.id === id) || (id === undefined && matches(row, where))) {
          rows.splice(rows.indexOf(row), 1)
        }
      }
    },
  }
  return { payload: payload as unknown as Payload, rows }
}

const take = (payload: Payload, hash: string, clock: { now: Date }) =>
  takeContactSlot(payload, hash, clock.now)

describe('contact rate limit (CMS-F09-S05-AC02, AC03)', () => {
  it('should allow 5 submissions in an hour and refuse the 6th', async () => {
    const clock = { now: new Date('2026-11-25T10:00:00Z') }
    const { payload } = fakePayload(clock)

    const results: boolean[] = []
    for (let i = 0; i < CONTACT_LIMIT + 1; i++) results.push(await take(payload, 'visitor', clock))

    expect(results).toEqual([true, true, true, true, true, false])
  })

  it('should count each visitor on their own', async () => {
    const clock = { now: new Date('2026-11-25T10:00:00Z') }
    const { payload } = fakePayload(clock)
    for (let i = 0; i < CONTACT_LIMIT; i++) await take(payload, 'visitor-a', clock)

    expect(await take(payload, 'visitor-a', clock)).toBe(false)
    expect(await take(payload, 'visitor-b', clock)).toBe(true)
  })

  it('should allow a new submission once the hour has passed', async () => {
    const clock = { now: new Date('2026-11-25T10:00:00Z') }
    const { payload } = fakePayload(clock)
    for (let i = 0; i < CONTACT_LIMIT; i++) await take(payload, 'visitor', clock)

    clock.now = new Date(clock.now.getTime() + CONTACT_WINDOW_MS + 1000)

    expect(await take(payload, 'visitor', clock)).toBe(true)
  })

  it('should not extend the block of a visitor who keeps trying', async () => {
    const clock = { now: new Date('2026-11-25T10:00:00Z') }
    const { payload, rows } = fakePayload(clock)
    for (let i = 0; i < CONTACT_LIMIT; i++) await take(payload, 'visitor', clock)

    for (let i = 0; i < 20; i++) await take(payload, 'visitor', clock)

    expect(rows).toHaveLength(CONTACT_LIMIT)
  })

  it('should remove the rows that are older than the hour', async () => {
    const clock = { now: new Date('2026-11-25T10:00:00Z') }
    const { payload, rows } = fakePayload(clock)
    await take(payload, 'old', clock)

    clock.now = new Date(clock.now.getTime() + CONTACT_WINDOW_MS + 1000)
    await take(payload, 'new', clock)

    expect(rows.map((row) => row.clientHash)).toEqual(['new'])
  })
})

describe('hashClient (CMS-F09 Q3)', () => {
  it('should give the same hash for the same address and secret', () => {
    expect(hashClient('203.0.113.7', 's1')).toBe(hashClient('203.0.113.7', 's1'))
  })

  it('should give another hash for another address or another secret', () => {
    expect(hashClient('203.0.113.7', 's1')).not.toBe(hashClient('203.0.113.8', 's1'))
    expect(hashClient('203.0.113.7', 's1')).not.toBe(hashClient('203.0.113.7', 's2'))
  })

  it('should not contain the address', () => {
    expect(hashClient('203.0.113.7', 's1')).not.toContain('203')
  })
})
