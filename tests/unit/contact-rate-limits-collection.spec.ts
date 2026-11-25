import type { Access } from 'payload'
import { describe, expect, it } from 'vitest'

import { ContactRateLimits } from '@/collections/ContactRateLimits'

const OPERATIONS = ['create', 'read', 'update', 'delete'] as const
const check = (access: Access, user: unknown) => access({ req: { user } } as Parameters<Access>[0])

describe('contact rate limit records (CMS-F09 Q3, R9)', () => {
  it('should deny every operation to a visitor and to a signed-in administrator', async () => {
    for (const operation of OPERATIONS) {
      for (const user of [null, { id: 1 }]) {
        expect(await check(ContactRateLimits.access![operation]!, user)).toBe(false)
      }
    }
  })

  it('should be hidden from the admin and keep only a hash, no address', () => {
    const names = ContactRateLimits.fields.map((field) => ('name' in field ? field.name : ''))

    expect(ContactRateLimits.admin?.hidden).toBe(true)
    expect(names).toEqual(['clientHash'])
  })
})
