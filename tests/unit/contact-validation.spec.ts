import { describe, expect, it } from 'vitest'

import {
  CONTACT_EMAIL_INVALID,
  CONTACT_EMAIL_TOO_LONG,
  CONTACT_MESSAGE_REQUIRED,
  CONTACT_MESSAGE_TOO_LONG,
  CONTACT_MESSAGE_TOO_SHORT,
  CONTACT_NAME_REQUIRED,
  CONTACT_NAME_TOO_LONG,
  validateContact,
} from '@/lib/validation/contact'

const valid = {
  name: 'Alex Morgan',
  email: 'user@example.com',
  message: 'Hello, I have a question.',
}

// An email of the given length: local part of 64 characters at most, then a domain.
const emailOfLength = (length: number) => {
  const domain = '@example.com'
  return `${'a'.repeat(length - domain.length)}${domain}`
}

describe('contact validation (CMS-F09-S04-AC01, AC02)', () => {
  it('should accept a name, an email and a message that follow the rules', () => {
    expect(validateContact(valid)).toEqual({ ok: true, data: valid })
  })

  it('should trim the values it accepts', () => {
    const result = validateContact({
      name: '  Alex  ',
      email: ' user@example.com ',
      message: `  ${valid.message}  `,
    })

    expect(result).toEqual({ ok: true, data: { ...valid, name: 'Alex' } })
  })

  it.each([
    ['an empty name', { ...valid, name: '' }, 'name', CONTACT_NAME_REQUIRED],
    ['a blank name', { ...valid, name: '   ' }, 'name', CONTACT_NAME_REQUIRED],
    [
      'a missing name',
      { email: valid.email, message: valid.message },
      'name',
      CONTACT_NAME_REQUIRED,
    ],
    ['an empty email', { ...valid, email: '' }, 'email', CONTACT_EMAIL_INVALID],
    ['an email without a domain', { ...valid, email: 'user@' }, 'email', CONTACT_EMAIL_INVALID],
    ['an empty message', { ...valid, message: '' }, 'message', CONTACT_MESSAGE_REQUIRED],
    ['a blank message', { ...valid, message: '          ' }, 'message', CONTACT_MESSAGE_REQUIRED],
  ] as const)('should reject %s', (_label, input, field, message) => {
    expect(validateContact(input)).toEqual({ ok: false, errors: { [field]: message } })
  })

  it.each([null, undefined, 'text', 42, []])('should reject %j as the whole input', (input) => {
    const result = validateContact(input)

    expect(result.ok).toBe(false)
  })

  it('should report every invalid field at once', () => {
    const result = validateContact({ name: '', email: 'user@', message: 'short' })

    expect(result).toEqual({
      ok: false,
      errors: {
        name: CONTACT_NAME_REQUIRED,
        email: CONTACT_EMAIL_INVALID,
        message: CONTACT_MESSAGE_TOO_SHORT,
      },
    })
  })

  it.each([
    ['a name', { ...valid, name: 123 }],
    ['an email', { ...valid, email: ['user@example.com'] }],
    ['a message', { ...valid, message: { text: valid.message } }],
  ])('should reject %s that is not text', (_label, input) => {
    expect(validateContact(input).ok).toBe(false)
  })
})

describe('contact validation limits (CMS-F09-S04-AC03)', () => {
  it('should accept a name of 100 characters and reject one of 101', () => {
    expect(validateContact({ ...valid, name: 'a'.repeat(100) }).ok).toBe(true)
    expect(validateContact({ ...valid, name: 'a'.repeat(101) })).toEqual({
      ok: false,
      errors: { name: CONTACT_NAME_TOO_LONG },
    })
  })

  it('should accept an email of 254 characters and reject one of 255', () => {
    // The 64-character limit of a local part is not checked here, only the length of the whole.
    const at254 = `${'a'.repeat(60)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(61)}.com`
    expect(at254.length).toBe(254)

    expect(validateContact({ ...valid, email: at254 }).ok).toBe(true)
    expect(validateContact({ ...valid, email: emailOfLength(255) })).toEqual({
      ok: false,
      errors: { email: CONTACT_EMAIL_TOO_LONG },
    })
  })

  it('should accept a message of 10 characters and reject one of 9', () => {
    expect(validateContact({ ...valid, message: 'a'.repeat(10) }).ok).toBe(true)
    expect(validateContact({ ...valid, message: 'a'.repeat(9) })).toEqual({
      ok: false,
      errors: { message: CONTACT_MESSAGE_TOO_SHORT },
    })
  })
})

describe('contact message length (CMS-F09-S11-AC02)', () => {
  it('should accept a message of 2000 characters and reject one of 2001', () => {
    expect(validateContact({ ...valid, message: 'a'.repeat(2000) }).ok).toBe(true)
    expect(validateContact({ ...valid, message: 'a'.repeat(2001) })).toEqual({
      ok: false,
      errors: { message: CONTACT_MESSAGE_TOO_LONG },
    })
  })

  it('should reject a very large message by its maximum length (S11 AC01)', () => {
    expect(validateContact({ ...valid, message: 'a'.repeat(1_000_000) })).toEqual({
      ok: false,
      errors: { message: CONTACT_MESSAGE_TOO_LONG },
    })
  })
})
