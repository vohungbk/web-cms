import { beforeEach, describe, expect, it, vi } from 'vitest'

import { handleContactSubmission, type ContactDeliveryMode } from '@/lib/contact-submission'
import { CONTACT_HONEYPOT_FIELD } from '@/lib/validation/contact'

const valid = {
  name: 'Alex Morgan',
  email: 'user@example.com',
  message: 'Hello, I have a question.',
}

const store = vi.fn()
const email = vi.fn()
const takeSlot = vi.fn()
const log = vi.fn()

const submit = (input: unknown, mode: ContactDeliveryMode = 'both') =>
  handleContactSubmission(input, { mode, delivery: { store, email }, takeSlot, log })

beforeEach(() => {
  for (const mock of [store, email, takeSlot, log]) mock.mockReset()
  store.mockResolvedValue(undefined)
  email.mockResolvedValue(undefined)
  takeSlot.mockResolvedValue(true)
})

describe('contact submission with invalid data (CMS-F09-S04-AC01, AC02)', () => {
  it('should reject the submission and name the invalid fields', async () => {
    const outcome = await submit({ ...valid, email: 'user@' })

    expect(outcome).toMatchObject({ status: 'invalid', errors: { email: expect.any(String) } })
  })

  it('should deliver nothing and use no slot of the limit when the data is invalid', async () => {
    await submit({ ...valid, name: '' })

    expect(store).not.toHaveBeenCalled()
    expect(email).not.toHaveBeenCalled()
    expect(takeSlot).not.toHaveBeenCalled()
  })
})

describe('contact submission spam (CMS-F09-S05)', () => {
  it('should reject a submission whose honeypot is filled (AC01)', async () => {
    const outcome = await submit({ ...valid, [CONTACT_HONEYPOT_FIELD]: 'https://spam.example' })

    expect(outcome).toEqual({ status: 'rejected' })
  })

  it('should treat an empty honeypot as a person', async () => {
    const outcome = await submit({ ...valid, [CONTACT_HONEYPOT_FIELD]: '' })

    expect(outcome).toEqual({ status: 'accepted' })
  })

  it('should reject a submission when the rate limit is used up (AC02, AC03)', async () => {
    takeSlot.mockResolvedValue(false)

    const outcome = await submit(valid)

    expect(outcome).toEqual({ status: 'limited' })
  })

  it('should deliver and store nothing for a spam submission (AC04)', async () => {
    takeSlot.mockResolvedValueOnce(false)

    await submit(valid)
    await submit({ ...valid, [CONTACT_HONEYPOT_FIELD]: 'x' })

    expect(store).not.toHaveBeenCalled()
    expect(email).not.toHaveBeenCalled()
  })

  it('should not use a slot of the limit for a honeypot submission', async () => {
    await submit({ ...valid, [CONTACT_HONEYPOT_FIELD]: 'x' })

    expect(takeSlot).not.toHaveBeenCalled()
  })
})

describe('contact submission with a rejected message (CMS-F09-S11-AC03)', () => {
  it.each([
    ['too long', 'a'.repeat(2001)],
    ['too short', 'a'.repeat(9)],
  ])('should deliver and store nothing when the message is %s', async (_label, message) => {
    const outcome = await submit({ ...valid, message })

    expect(outcome.status).toBe('invalid')
    expect(store).not.toHaveBeenCalled()
    expect(email).not.toHaveBeenCalled()
  })
})

describe('contact delivery mode (CMS-F09-S10-AC01, AC02)', () => {
  it('should run only the email path in email mode', async () => {
    const outcome = await submit(valid, 'email')

    expect(outcome).toEqual({ status: 'accepted' })
    expect(email).toHaveBeenCalledWith(valid)
    expect(store).not.toHaveBeenCalled()
  })

  it('should run only the storage path in stored mode', async () => {
    const outcome = await submit(valid, 'stored')

    expect(outcome).toEqual({ status: 'accepted' })
    expect(store).toHaveBeenCalledWith(valid)
    expect(email).not.toHaveBeenCalled()
  })

  it('should run both paths in both mode, storage first', async () => {
    const order: string[] = []
    store.mockImplementation(async () => void order.push('store'))
    email.mockImplementation(async () => void order.push('email'))

    const outcome = await submit(valid, 'both')

    expect(outcome).toEqual({ status: 'accepted' })
    expect(order).toEqual(['store', 'email'])
  })

  it('should send no email when storage fails in both mode', async () => {
    store.mockRejectedValue(new Error('database down'))

    const outcome = await submit(valid, 'both')

    expect(outcome).toEqual({ status: 'failed' })
    expect(email).not.toHaveBeenCalled()
  })
})

describe('contact submission logs (CMS-F09-S09-AC03)', () => {
  it('should log a fixed text without the message, the address or the error', async () => {
    email.mockRejectedValue(new Error('Resend key re_live_abc123 was refused'))

    const outcome = await submit(valid, 'email')

    expect(outcome).toEqual({ status: 'failed' })
    expect(log).toHaveBeenCalledTimes(1)
    const logged = JSON.stringify(log.mock.calls)
    for (const secret of ['re_live_abc123', valid.name, valid.email, valid.message]) {
      expect(logged).not.toContain(secret)
    }
  })
})

describe('contact submission with a failed delivery path (CMS-F09-S06-AC03, S08)', () => {
  it('should still succeed and log the failure when email fails after the message was stored (S06 AC03, S08 AC01)', async () => {
    email.mockRejectedValue(new Error('provider down'))

    const outcome = await submit(valid, 'both')

    expect(outcome).toEqual({ status: 'accepted' })
    expect(store).toHaveBeenCalledWith(valid)
    expect(log).toHaveBeenCalledTimes(1)
  })

  it('should return an error and send no email when storage fails (S07 AC05, S08 AC02)', async () => {
    store.mockRejectedValue(new Error('database down'))

    const outcome = await submit(valid, 'both')

    expect(outcome).toEqual({ status: 'failed' })
    expect(email).not.toHaveBeenCalled()
  })

  it('should return an error when storage fails in stored mode (S07 AC05)', async () => {
    store.mockRejectedValue(new Error('database down'))

    expect(await submit(valid, 'stored')).toEqual({ status: 'failed' })
  })

  it('should return an error when email fails and nothing was stored, in email mode (S08 AC02)', async () => {
    email.mockRejectedValue(new Error('provider down'))

    expect(await submit(valid, 'email')).toEqual({ status: 'failed' })
  })

  it('should log the failure without the message, the address or the error text (S08 AC04)', async () => {
    store.mockRejectedValue(new Error('password=hunter2 refused'))

    await submit(valid, 'both')

    const logged = JSON.stringify(log.mock.calls)
    for (const secret of ['hunter2', valid.name, valid.email, valid.message]) {
      expect(logged).not.toContain(secret)
    }
  })

  it('should accept the same submission on a retry once the path works again (S08 AC05)', async () => {
    store.mockRejectedValueOnce(new Error('database down'))

    expect(await submit(valid, 'both')).toEqual({ status: 'failed' })
    expect(await submit(valid, 'both')).toEqual({ status: 'accepted' })
  })
})

describe('contact submission failure shows no secret (PUB-F06-S11 AC03)', () => {
  it('should answer failed and log a fixed text when the email provider error holds a key', async () => {
    email.mockRejectedValue(new Error('Bearer re_fake_key_123 refused'))

    const outcome = await submit(valid, 'email')

    expect(outcome).toEqual({ status: 'failed' })
    expect(JSON.stringify(log.mock.calls)).not.toContain('re_fake_key_123')
  })
})
