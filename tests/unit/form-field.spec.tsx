import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { FormField } from '@/components/FormField'

describe('form field (PUB-F10-S06)', () => {
  it('should link the label to the input (AC01)', () => {
    render(<FormField label="Name" name="name" />)

    expect(screen.getByLabelText('Name').tagName).toBe('INPUT')
  })

  it('should keep the label linked when the visitor gives their own id', () => {
    render(<FormField label="Email" name="email" id="contact-email" />)

    expect(screen.getByLabelText('Email').id).toBe('contact-email')
  })

  it('should mark a required field as required (AC04)', () => {
    render(<FormField label="Name" name="name" required />)
    const input = screen.getByLabelText('Name')

    expect((input as HTMLInputElement).required).toBe(true)
  })

  it('should not mark an optional field as required (AC04)', () => {
    render(<FormField label="Phone" name="phone" />)

    expect((screen.getByLabelText('Phone') as HTMLInputElement).required).toBe(false)
  })

  it('should show no error state when there is no error', () => {
    render(<FormField label="Name" name="name" />)
    const input = screen.getByLabelText('Name')

    expect(input.getAttribute('aria-invalid')).toBeNull()
    expect(input.getAttribute('aria-describedby')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('should link the error to its field (AC02)', () => {
    render(<FormField label="Name" name="name" error="Please enter your name." />)
    const input = screen.getByLabelText('Name')
    const error = screen.getByText('Please enter your name.')

    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe(error.id)
  })

  it('should announce the error when it appears (AC03)', () => {
    const { rerender } = render(<FormField label="Name" name="name" />)
    expect(screen.queryByRole('alert')).toBeNull()

    rerender(<FormField label="Name" name="name" error="Please enter your name." />)

    expect(screen.getByRole('alert').textContent).toBe('Please enter your name.')
  })

  it('should give each field its own error id', () => {
    render(
      <>
        <FormField label="Name" name="name" error="Enter a name." />
        <FormField label="Email" name="email" error="Enter an email." />
      </>,
    )

    expect(screen.getByText('Enter a name.').id).not.toBe(screen.getByText('Enter an email.').id)
  })
})
