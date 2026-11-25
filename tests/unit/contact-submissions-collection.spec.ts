import type { Access } from 'payload'
import { describe, expect, it } from 'vitest'

import { ContactSubmissions } from '@/collections/ContactSubmissions'
import {
  CONTACT_EMAIL_MAX,
  CONTACT_MESSAGE_MAX,
  CONTACT_MESSAGE_MIN,
  CONTACT_NAME_MAX,
} from '@/lib/validation/contact'

const check = (access: Access, user: unknown) => access({ req: { user } } as Parameters<Access>[0])
const admin = { id: 1 }

describe('contact submissions collection (CMS-F09-S07)', () => {
  it('should keep only the name, the email, the message and the created time (AC02, AC03)', () => {
    const names = ContactSubmissions.fields.map((field) => ('name' in field ? field.name : ''))

    expect(names).toEqual(['name', 'email', 'message', 'createdAt'])
    expect(ContactSubmissions.timestamps).toBe(false)
  })

  it('should let a signed-in administrator read submissions and nobody else (AC04)', async () => {
    expect(await check(ContactSubmissions.access!.read!, admin)).toBe(true)
    expect(await check(ContactSubmissions.access!.read!, null)).toBe(false)
  })

  it.each(['create', 'update', 'delete'] as const)(
    'should deny the %s operation to a visitor and to an administrator (R4)',
    async (operation) => {
      for (const user of [null, admin]) {
        expect(await check(ContactSubmissions.access![operation]!, user)).toBe(false)
      }
    },
  )

  it('should limit the fields to the lengths of the contact form', () => {
    const field = (name: string) =>
      ContactSubmissions.fields.find((f) => 'name' in f && f.name === name) as Record<
        string,
        unknown
      >

    expect(field('name').maxLength).toBe(CONTACT_NAME_MAX)
    expect(field('email').maxLength).toBe(CONTACT_EMAIL_MAX)
    expect(field('message')).toMatchObject({
      minLength: CONTACT_MESSAGE_MIN,
      maxLength: CONTACT_MESSAGE_MAX,
    })
  })
})
