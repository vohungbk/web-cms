import { beforeEach, describe, expect, it, vi } from 'vitest'

import { sendContact } from '@/app/(frontend)/contact/actions'
import { INITIAL_CONTACT_STATE } from '@/lib/contact-form'

const processContact = vi.hoisted(() => vi.fn())
const forwardedFor = vi.hoisted(() => ({ value: '203.0.113.7' as string | null }))
vi.mock('@/lib/contact-handler', () => ({ processContact }))
vi.mock('next/headers', () => ({
  headers: async () =>
    new Headers(forwardedFor.value ? { 'x-forwarded-for': forwardedFor.value } : {}),
}))

const form = (values: Record<string, string>) => {
  const formData = new FormData()
  for (const [name, value] of Object.entries(values)) formData.set(name, value)
  return formData
}
const valid = {
  name: 'Alex Morgan',
  email: 'user@example.com',
  message: 'Hello, I have a question.',
}

beforeEach(() => {
  processContact.mockReset()
  forwardedFor.value = '203.0.113.7'
})

describe('contact form action (PUB-F06-S03 AC07, S04, S12)', () => {
  it('should return success with empty values when the message is accepted', async () => {
    processContact.mockResolvedValue({ status: 'accepted' })

    const state = await sendContact(INITIAL_CONTACT_STATE, form(valid))

    expect(state).toEqual({
      status: 'success',
      errors: {},
      values: { name: '', email: '', message: '' },
    })
  })

  it('should return the field errors and keep the values when the server rejects the fields', async () => {
    const errors = { email: 'Enter a valid email address.' }
    processContact.mockResolvedValue({ status: 'invalid', errors })

    const state = await sendContact(INITIAL_CONTACT_STATE, form({ ...valid, email: 'user@' }))

    expect(state).toEqual({ status: 'invalid', errors, values: { ...valid, email: 'user@' } })
  })

  it('should return the limited state without a field error when the rate limit is used up (S09 AC02)', async () => {
    processContact.mockResolvedValue({ status: 'limited' })

    const state = await sendContact(INITIAL_CONTACT_STATE, form(valid))

    expect(state).toEqual({ status: 'limited', errors: {}, values: valid })
  })

  it.each(['rejected', 'failed'])(
    'should keep the values and show no field error when the outcome is %s',
    async (status) => {
      processContact.mockResolvedValue({ status })

      const state = await sendContact(INITIAL_CONTACT_STATE, form(valid))

      expect(state).toEqual({ status: 'failed', errors: {}, values: valid })
    },
  )

  it('should send the visitor address and the honeypot value to the handler', async () => {
    processContact.mockResolvedValue({ status: 'rejected' })

    await sendContact(INITIAL_CONTACT_STATE, form({ ...valid, website: 'spam' }))

    expect(processContact).toHaveBeenCalledWith({ ...valid, website: 'spam' }, '203.0.113.7')
  })

  it('should treat missing fields as empty text, as a post without JavaScript can omit them', async () => {
    processContact.mockResolvedValue({ status: 'invalid', errors: {} })

    await sendContact(INITIAL_CONTACT_STATE, form({}))

    expect(processContact).toHaveBeenCalledWith(
      { name: '', email: '', message: '', website: '' },
      '203.0.113.7',
    )
  })
})
