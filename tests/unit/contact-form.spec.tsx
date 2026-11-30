import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ContactForm } from '@/components/ContactForm'
import { CONTACT_FORM_COPY } from '@/lib/contact-page'
import {
  CONTACT_EMAIL_INVALID,
  CONTACT_EMAIL_TOO_LONG,
  CONTACT_MESSAGE_REQUIRED,
  CONTACT_MESSAGE_TOO_LONG,
  CONTACT_MESSAGE_TOO_SHORT,
  CONTACT_NAME_REQUIRED,
  CONTACT_NAME_TOO_LONG,
} from '@/lib/validation/contact'

const sendContact = vi.hoisted(() => vi.fn())
vi.mock('@/app/(frontend)/contact/actions', () => ({ sendContact }))

const valid = {
  name: 'Alex Morgan',
  email: 'user@example.com',
  message: 'Hello, I have a question.',
}
const emailOfLength = (length: number) =>
  `${'a'.repeat(length - '@example.com'.length)}@example.com`

const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement
const fill = (values: Partial<typeof valid>) => {
  for (const [name, value] of Object.entries(values)) {
    fireEvent.change(field(name[0].toUpperCase() + name.slice(1)), { target: { value } })
  }
}
const send = async () => {
  await act(async () => {
    fireEvent.submit(screen.getByRole('form', { name: CONTACT_FORM_COPY.heading }))
  })
}
const errorOf = (label: string) => {
  const id = field(label).getAttribute('aria-describedby')
  return id ? document.getElementById(id)?.textContent : undefined
}

beforeEach(() => {
  // A valid form reaches the action, which answers with the empty state unless a test says more.
  sendContact
    .mockReset()
    .mockResolvedValue({ status: 'idle', errors: {}, values: { name: '', email: '', message: '' } })
  render(<ContactForm />)
})

describe('contact form validation in the browser (PUB-F06-S03 AC01 to AC06)', () => {
  it('should show a name error when the name is empty (AC01)', async () => {
    fill({ ...valid, name: '' })
    await send()

    expect(errorOf('Name')).toBe(CONTACT_NAME_REQUIRED)
  })

  it('should show an email error when the email is empty (AC02)', async () => {
    fill({ ...valid, email: '' })
    await send()

    expect(errorOf('Email')).toBe(CONTACT_EMAIL_INVALID)
  })

  it('should show an email format error when the email is user@ (AC03)', async () => {
    fill({ ...valid, email: 'user@' })
    await send()

    expect(errorOf('Email')).toBe(CONTACT_EMAIL_INVALID)
  })

  it('should show a message error when the message is empty (AC04)', async () => {
    fill({ ...valid, message: '' })
    await send()

    expect(errorOf('Message')).toBe(CONTACT_MESSAGE_REQUIRED)
  })

  it('should show an error for every invalid field at once', async () => {
    await send()

    expect(screen.getAllByRole('alert')).toHaveLength(3)
    expect(field('Name').getAttribute('aria-invalid')).toBe('true')
  })

  it('should not send anything when a field is invalid (AC05)', async () => {
    fill({ ...valid, email: 'user@' })
    await send()

    expect(sendContact).not.toHaveBeenCalled()
  })

  it('should not use the browser bubbles, so the errors look like the design', () => {
    const form = screen.getByRole('form', { name: CONTACT_FORM_COPY.heading }) as HTMLFormElement
    expect(form.noValidate).toBe(true)
  })

  it.each([
    ['name of 100 characters', { name: 'a'.repeat(100) }, 'Name', undefined],
    ['name of 101 characters', { name: 'a'.repeat(101) }, 'Name', CONTACT_NAME_TOO_LONG],
    ['email of 254 characters', { email: emailOfLength(254) }, 'Email', undefined],
    ['email of 255 characters', { email: emailOfLength(255) }, 'Email', CONTACT_EMAIL_TOO_LONG],
    ['message of 9 characters', { message: 'a'.repeat(9) }, 'Message', CONTACT_MESSAGE_TOO_SHORT],
    ['message of 10 characters', { message: 'a'.repeat(10) }, 'Message', undefined],
    ['message of 2000 characters', { message: 'a'.repeat(2000) }, 'Message', undefined],
    [
      'message of 2001 characters',
      { message: 'a'.repeat(2001) },
      'Message',
      CONTACT_MESSAGE_TOO_LONG,
    ],
  ])('should check the limit for a %s (AC06)', async (_label, change, label, expected) => {
    fill({ ...valid, ...change })
    await send()

    expect(errorOf(label)).toBe(expected)
  })
})

describe('contact form sending (PUB-F06-S04, S03 AC07)', () => {
  it('should send the form to the server action when every field is valid (S04 AC01)', async () => {
    sendContact.mockResolvedValue({ status: 'idle', errors: {}, values: valid })
    fill(valid)
    await send()

    expect(sendContact).toHaveBeenCalledTimes(1)
    const formData = sendContact.mock.calls[0][1] as FormData
    expect(Object.fromEntries(formData)).toMatchObject(valid)
  })

  it('should show the success message and clear the fields after an accepted message (S04 AC05)', async () => {
    sendContact.mockResolvedValue({
      status: 'success',
      errors: {},
      values: { name: '', email: '', message: '' },
    })
    fill(valid)
    await send()

    expect(screen.getByRole('status').textContent).toBe(CONTACT_FORM_COPY.success)
    expect(field('Name').value).toBe('')
    expect(field('Message').value).toBe('')
  })

  it('should show the errors of the server and keep the values (S03 AC07)', async () => {
    sendContact.mockResolvedValue({
      status: 'invalid',
      errors: { email: CONTACT_EMAIL_INVALID },
      values: valid,
    })
    fill(valid)
    await send()

    expect(errorOf('Email')).toBe(CONTACT_EMAIL_INVALID)
    expect(field('Name').value).toBe(valid.name)
    expect(field('Message').value).toBe(valid.message)
  })

  it('should not show the success message before anything is sent', () => {
    expect(screen.queryByRole('status')).toBeNull()
  })
})

const success = { status: 'success', errors: {}, values: { name: '', email: '', message: '' } }
const failed = { status: 'failed', errors: {}, values: valid }
const sendButton = () => screen.getByRole('button') as HTMLButtonElement

// An action that stays open until the test settles it, to look at the form while it sends.
const pendingSend = () => {
  let settle: (state: unknown) => void = () => {}
  sendContact.mockReturnValue(new Promise((resolve) => (settle = resolve)))
  return (state: unknown) => act(async () => settle(state))
}

describe('contact form while sending (PUB-F06-S05)', () => {
  it('should disable Send and show Sending... with a progress indicator (AC01)', async () => {
    pendingSend()
    fill(valid)
    await send()

    expect(sendButton().disabled).toBe(true)
    expect(sendButton().textContent).toBe(CONTACT_FORM_COPY.sending)
    expect(sendButton().querySelector('span[aria-hidden="true"]')).toBeTruthy()
  })

  it('should send only once when the visitor submits twice (AC02, AC03)', async () => {
    pendingSend()
    fill(valid)
    await send()
    await send()
    await send()

    expect(sendContact).toHaveBeenCalledTimes(1)
  })

  it('should enable Send again when the message is accepted (AC04)', async () => {
    const settle = pendingSend()
    fill(valid)
    await send()
    await settle(success)

    expect(sendButton().disabled).toBe(false)
    expect(sendButton().textContent).toBe(CONTACT_FORM_COPY.send)
  })

  it('should enable Send again when the send fails (AC04)', async () => {
    const settle = pendingSend()
    fill(valid)
    await send()
    await settle(failed)

    expect(sendButton().disabled).toBe(false)
  })

  it('should not show the previous result while a new send is open', async () => {
    sendContact.mockResolvedValueOnce(failed)
    fill(valid)
    await send()
    expect(screen.getByRole('alert')).toBeTruthy()

    pendingSend()
    await send()

    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('contact form when the send fails (PUB-F06-S07)', () => {
  const FAILURE_MESSAGE = 'Sorry, we could not send your message. Please try again.'

  it('should show the error message when delivery fails (AC01, AC05)', async () => {
    sendContact.mockResolvedValue(failed)
    fill(valid)
    await send()

    expect(screen.getByRole('alert').textContent).toBe(FAILURE_MESSAGE)
  })

  it('should keep the entered values when delivery fails (AC02)', async () => {
    sendContact.mockResolvedValue(failed)
    fill(valid)
    await send()

    expect(field('Name').value).toBe(valid.name)
    expect(field('Email').value).toBe(valid.email)
    expect(field('Message').value).toBe(valid.message)
  })

  it('should offer Try again and send again with the same values (AC03)', async () => {
    sendContact.mockResolvedValueOnce(failed).mockResolvedValueOnce(success)
    fill(valid)
    await send()
    expect(sendButton().textContent).toBe(CONTACT_FORM_COPY.retry)

    await send()

    expect(sendContact).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('status').textContent).toBe(CONTACT_FORM_COPY.success)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('should show the error message and keep the values when the connection fails (AC04)', async () => {
    sendContact.mockRejectedValue(new Error('fetch failed'))
    fill(valid)
    await send()

    expect(screen.getByRole('alert').textContent).toBe(FAILURE_MESSAGE)
    expect(field('Name').value).toBe(valid.name)
    expect(field('Message').value).toBe(valid.message)
    expect(sendButton().disabled).toBe(false)
  })

  it('should show no technical detail of the failure (AC06)', async () => {
    sendContact.mockRejectedValue(new Error('ECONNRESET at 10.0.0.5:5432 password=secret'))
    fill(valid)
    await send()

    const text = screen.getByRole('alert').textContent ?? ''
    expect(text).not.toMatch(/ECONNRESET|10\.0\.0\.5|secret|Error/)
  })
})

const limited = { status: 'limited', errors: {}, values: valid }
const honeypot = () => document.querySelector('input[name="website"]') as HTMLInputElement

describe('contact form honeypot (PUB-F06-S08 AC01, AC02, AC05)', () => {
  it('should hide the honeypot from people and assistive technology (AC01)', () => {
    expect(honeypot().closest('[aria-hidden="true"]')).toBeTruthy()
    expect(honeypot().closest('[aria-hidden="true"]')?.className).toContain('h-0 w-0')
  })

  it('should keep the honeypot out of the keyboard order and away from autofill (AC02)', () => {
    expect(honeypot().tabIndex).toBe(-1)
    expect(honeypot().autocomplete).toBe('off')
  })

  it('should send an empty honeypot with a valid form (AC05)', async () => {
    fill(valid)
    await send()

    const sent = sendContact.mock.calls.at(-1)?.[1] as FormData
    expect(sent.get('website')).toBe('')
  })

  it('should send the honeypot value when a bot fills it (AC03)', async () => {
    fill(valid)
    fireEvent.change(honeypot(), { target: { value: 'https://spam.example' } })
    await send()

    const sent = sendContact.mock.calls.at(-1)?.[1] as FormData
    expect(sent.get('website')).toBe('https://spam.example')
  })

  it('should show the same error as any failure when the submission is rejected (AC04)', async () => {
    sendContact.mockResolvedValue(failed)
    fill(valid)
    await send()

    expect(screen.getByRole('alert').textContent).toBe(CONTACT_FORM_COPY.failure)
  })
})

describe('contact form when the rate limit is used up (PUB-F06-S09 AC02)', () => {
  it('should show a try-again-later message and keep the values', async () => {
    sendContact.mockResolvedValue(limited)
    fill(valid)
    await send()

    expect(screen.getByRole('alert').textContent).toBe(CONTACT_FORM_COPY.limited)
    expect(field('Message').value).toBe(valid.message)
    expect(sendButton().textContent).toBe(CONTACT_FORM_COPY.retry)
  })
})
