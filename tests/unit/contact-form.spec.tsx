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
