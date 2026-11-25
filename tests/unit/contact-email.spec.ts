import { describe, expect, it, vi } from 'vitest'

import { DEFAULT_CONTACT_FROM, sendContactEmail } from '@/lib/contact-email'

const submission = {
  name: 'Alex Morgan',
  email: 'user@example.com',
  message: 'Hello, I have a question.',
}
const settings = {
  apiKey: 're_fake_key_for_tests',
  to: 'owner@example.com',
  from: 'site@example.com',
}

const okFetch = () => vi.fn().mockResolvedValue(new Response('{}', { status: 200 }))
const bodyOf = (send: ReturnType<typeof okFetch>) => JSON.parse(send.mock.calls[0][1].body)

describe('contact email (CMS-F09-S06-AC01, AC02, AC04)', () => {
  it('should send the email through Resend to the configured recipient (AC01, AC04)', async () => {
    const send = okFetch()

    await sendContactEmail(submission, settings, send)

    expect(send).toHaveBeenCalledTimes(1)
    expect(send.mock.calls[0][0]).toBe('https://api.resend.com/emails')
    expect(send.mock.calls[0][1].method).toBe('POST')
    expect(bodyOf(send).to).toEqual(['owner@example.com'])
  })

  it('should keep the key in the authorization header and out of the body (AC04)', async () => {
    const send = okFetch()

    await sendContactEmail(submission, settings, send)

    expect(send.mock.calls[0][1].headers.Authorization).toBe(`Bearer ${settings.apiKey}`)
    expect(send.mock.calls[0][1].body).not.toContain(settings.apiKey)
  })

  it('should contain the sender name, the sender email and the message (AC02)', async () => {
    const send = okFetch()

    await sendContactEmail(submission, settings, send)

    const { text } = bodyOf(send)
    expect(text).toContain('Alex Morgan')
    expect(text).toContain('user@example.com')
    expect(text).toContain('Hello, I have a question.')
  })

  it('should send from the configured address and reply to the visitor', async () => {
    const send = okFetch()

    await sendContactEmail(submission, settings, send)

    expect(bodyOf(send)).toMatchObject({ from: 'site@example.com', reply_to: 'user@example.com' })
  })

  it('should use the test sender of Resend when no sender is configured', async () => {
    const send = okFetch()

    await sendContactEmail(submission, { ...settings, from: undefined }, send)

    expect(bodyOf(send).from).toBe(DEFAULT_CONTACT_FROM)
  })

  it('should send plain text only, so nothing typed by the visitor is read as markup', async () => {
    const send = okFetch()

    await sendContactEmail(
      { ...submission, message: '<script>alert(1)</script> hello' },
      settings,
      send,
    )

    expect(bodyOf(send)).not.toHaveProperty('html')
  })

  it('should keep the subject on one line when the name has a line break', async () => {
    const send = okFetch()

    await sendContactEmail({ ...submission, name: 'Alex\r\nBcc: spam@example.com' }, settings, send)

    expect(bodyOf(send).subject).not.toMatch(/[\r\n]/)
  })
})

describe('contact email failures (CMS-F09-S06-AC03, S08-AC04)', () => {
  it.each([
    ['the key', { ...settings, apiKey: undefined }],
    ['the recipient', { ...settings, to: undefined }],
  ])('should fail without calling Resend when %s is missing', async (_label, missing) => {
    const send = okFetch()

    await expect(sendContactEmail(submission, missing, send)).rejects.toThrow()
    expect(send).not.toHaveBeenCalled()
  })

  it('should fail when Resend refuses the request', async () => {
    const send = vi.fn().mockResolvedValue(new Response('{}', { status: 503 }))

    await expect(sendContactEmail(submission, settings, send)).rejects.toThrow()
  })

  it('should fail when Resend cannot be reached', async () => {
    const send = vi.fn().mockRejectedValue(new TypeError('fetch failed'))

    await expect(sendContactEmail(submission, settings, send)).rejects.toThrow()
  })

  it('should not put the key, the address or the message in the error', async () => {
    const send = vi.fn().mockResolvedValue(new Response('{}', { status: 401 }))

    const error = await sendContactEmail(submission, settings, send).catch((e: Error) => e)

    for (const secret of [settings.apiKey, settings.to, submission.email, submission.message]) {
      expect((error as Error).message).not.toContain(secret)
    }
  })
})
