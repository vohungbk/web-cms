import type { PayloadRequest } from 'payload'
import { ValidationError } from 'payload'
import { describe, expect, it } from 'vitest'

import { validateLoginInput } from '@/collections/Users'
import { validateSignIn } from '@/lib/validation/sign-in'

const VALID = { email: 'user@example.com', password: 'Fake-Pass-123' }

describe('validateSignIn (CMS-F01-S02 V1, V2)', () => {
  it('should accept a valid email and password', () => {
    expect(validateSignIn(VALID)).toEqual([])
  })

  it('should accept an email with spaces around it', () => {
    expect(validateSignIn({ ...VALID, email: '  user@example.com ' })).toEqual([])
  })

  it('should return an email error when the email is empty', () => {
    expect(validateSignIn({ ...VALID, email: '' })).toEqual([
      { path: 'email', messageKey: 'validation:emailAddress' },
    ])
  })

  it('should return an email error when the email is only spaces', () => {
    expect(validateSignIn({ ...VALID, email: '   ' })).toEqual([
      { path: 'email', messageKey: 'validation:emailAddress' },
    ])
  })

  it.each(['user@', 'user', '@example.com', 'user@@example.com'])(
    'should return an email format error when the email is %j',
    (email) => {
      expect(validateSignIn({ ...VALID, email })).toEqual([
        { path: 'email', messageKey: 'validation:emailAddress' },
      ])
    },
  )

  it('should return a required error when the password is empty', () => {
    expect(validateSignIn({ ...VALID, password: '' })).toEqual([
      { path: 'password', messageKey: 'validation:required' },
    ])
  })

  it('should return a required error when the password is only spaces', () => {
    expect(validateSignIn({ ...VALID, password: '   ' })).toEqual([
      { path: 'password', messageKey: 'validation:required' },
    ])
  })

  it('should return one error per field when both fields are missing', () => {
    expect(validateSignIn({})).toEqual([
      { path: 'email', messageKey: 'validation:emailAddress' },
      { path: 'password', messageKey: 'validation:required' },
    ])
  })

  it('should return errors when the input is not an object', () => {
    expect(validateSignIn(undefined)).toHaveLength(2)
    expect(validateSignIn({ email: 42, password: ['x'] })).toHaveLength(2)
  })
})

describe('validateLoginInput hook (CMS-F01-S02-AC05)', () => {
  const req = { t: (key: string) => key } as unknown as PayloadRequest
  const run = (operation: string, data: unknown) =>
    validateLoginInput({
      args: { data },
      operation,
      req,
      collection: {},
      context: {},
    } as never)

  it('should pass the args through when the login data is valid', () => {
    expect(run('login', VALID)).toEqual({ data: VALID })
  })

  it('should throw a validation error on the email path when the email format is invalid', () => {
    try {
      run('login', { ...VALID, email: 'user@' })
      expect.unreachable('expected a ValidationError')
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError)
      expect((error as ValidationError).data.errors).toEqual([
        { path: 'email', message: 'validation:emailAddress' },
      ])
    }
  })

  it('should throw a validation error on the password path when the password is empty', () => {
    expect(() => run('login', { ...VALID, password: '' })).toThrow(ValidationError)
  })

  it('should not validate other operations', () => {
    expect(() => run('create', { email: 'user@' })).not.toThrow()
  })
})
