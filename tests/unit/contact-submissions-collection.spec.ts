import type { Access } from 'payload'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ContactSubmissions } from '@/collections/ContactSubmissions'
import {
  CONTACT_EMAIL_MAX,
  CONTACT_MESSAGE_MAX,
  CONTACT_MESSAGE_MIN,
  CONTACT_NAME_MAX,
} from '@/lib/validation/contact'

const getEnv = vi.hoisted(() => vi.fn())
vi.mock('@/lib/env', () => ({ getEnv }))

const check = (access: Access, user: unknown) => access({ req: { user } } as Parameters<Access>[0])
const admin = { id: 1, role: 'administrator' }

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

  it.each(['create', 'update'] as const)(
    'should deny the %s operation to a visitor and to an administrator (S01 AC03, S02 AC05)',
    async (operation) => {
      for (const user of [null, admin]) {
        expect(await check(ContactSubmissions.access![operation]!, user)).toBe(false)
      }
    },
  )

  it('should let a signed-in administrator delete a submission and nobody else (S03 AC01, AC03)', async () => {
    expect(await check(ContactSubmissions.access!.delete!, admin)).toBe(true)
    expect(await check(ContactSubmissions.access!.delete!, null)).toBe(false)
  })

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

describe('contact submissions screens (CMS-F09-S01, S02, S12)', () => {
  afterEach(() => getEnv.mockReset())

  it('should list the newest submission first (S01 AC01)', () => {
    expect(ContactSubmissions.defaultSort).toBe('-createdAt')
  })

  it('should list the name, the email, the date and the message (S01 AC02)', () => {
    expect(ContactSubmissions.admin?.defaultColumns).toEqual([
      'name',
      'email',
      'createdAt',
      'message',
    ])
  })

  it.each([
    ['stored', false],
    ['both', false],
    ['email', true],
  ])('should set the screens hidden in %s mode to %s (S01 AC04, S12 AC05)', (mode, expected) => {
    getEnv.mockReturnValue({ CONTACT_DELIVERY_MODE: mode })
    const hidden = ContactSubmissions.admin!.hidden as () => boolean

    expect(hidden()).toBe(expected)
  })

  it('should add a Back button to a submission (S02 AC03)', () => {
    expect(ContactSubmissions.admin?.components?.edit?.beforeDocumentControls).toEqual([
      { path: '/components/CancelButton#CancelButton', clientProps: { label: 'Back' } },
    ])
  })
})
