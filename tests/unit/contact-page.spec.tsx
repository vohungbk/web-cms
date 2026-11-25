import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ContactPage from '@/app/(frontend)/contact/page'
import { CONTACT_FORM_COPY, PRIVACY_PATH } from '@/lib/contact-page'

const getSiteSettings = vi.hoisted(() => vi.fn())
vi.mock('@/lib/site-settings', () => ({ getSiteSettings }))

const settings = (overrides: Record<string, unknown> = {}) => ({
  siteName: 'Acme',
  logo: null,
  contactEmail: null,
  contactPhone: null,
  socialLinks: [],
  ...overrides,
})
const renderPage = async () => render(await ContactPage())
const form = () => screen.getByRole('form', { name: CONTACT_FORM_COPY.heading })

beforeEach(() => getSiteSettings.mockReset().mockResolvedValue(settings()))

describe('contact page form (PUB-F06-S01, S02)', () => {
  it('should show the contact form when the page loads (S01 AC01)', async () => {
    await renderPage()

    expect(form()).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy()
  })

  it('should show one h1 with the page heading', async () => {
    await renderPage()

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it.each([
    ['Name', 'INPUT', 'name'],
    ['Email', 'INPUT', 'email'],
    ['Message', 'TEXTAREA', 'message'],
  ])('should show a required %s field with a visible label (S02)', async (label, tag, name) => {
    await renderPage()
    const field = screen.getByLabelText(label) as HTMLInputElement

    expect(field.tagName).toBe(tag)
    expect(field.name).toBe(name)
    expect(field.required).toBe(true)
  })

  it('should start with every field empty (S01 AC04)', async () => {
    await renderPage()

    for (const label of ['Name', 'Email', 'Message']) {
      expect((screen.getByLabelText(label) as HTMLInputElement).value).toBe('')
    }
  })

  it('should not show an error before the visitor sends anything', async () => {
    await renderPage()

    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('should not reload the page or send the data when Send is clicked', async () => {
    await renderPage()
    const submit = new Event('submit', { bubbles: true, cancelable: true })

    form().dispatchEvent(submit)

    expect(submit.defaultPrevented).toBe(true)
  })
})

describe('contact page privacy notice (PUB-F06-S10)', () => {
  it('should show the privacy notice inside the form, before Send (AC01)', async () => {
    await renderPage()
    const notice = within(form()).getByText(/We’ll only use your details/)
    const send = screen.getByRole('button', { name: 'Send' })

    expect(notice.compareDocumentPosition(send) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('should link the notice to the privacy page (AC02)', async () => {
    await renderPage()

    expect(screen.getByRole('link', { name: 'Privacy policy' }).getAttribute('href')).toBe(
      PRIVACY_PATH,
    )
  })

  it('should not ask for a consent checkbox (AC03)', async () => {
    await renderPage()

    expect(screen.queryByRole('checkbox')).toBeNull()
  })
})

describe('contact page details (PUB-F06-S01 AC02, AC03)', () => {
  it('should show the email, phone and social links of Site Settings (AC02)', async () => {
    getSiteSettings.mockResolvedValue(
      settings({
        contactEmail: 'hello@example.com',
        contactPhone: '+1 (555) 123-4567',
        socialLinks: [{ platform: 'linkedin', url: 'https://linkedin.com/company/acme' }],
      }),
    )
    await renderPage()
    const details = screen.getByTestId('contact-details')

    expect(
      within(details).getByRole('link', { name: 'hello@example.com' }).getAttribute('href'),
    ).toBe('mailto:hello@example.com')
    expect(
      within(details).getByRole('link', { name: '+1 (555) 123-4567' }).getAttribute('href'),
    ).toBe('tel:+15551234567')
    const social = within(details).getByRole('link', { name: 'LinkedIn' })
    expect(social.getAttribute('href')).toBe('https://linkedin.com/company/acme')
    expect(social.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('should show only the details that are set', async () => {
    getSiteSettings.mockResolvedValue(settings({ contactEmail: 'hello@example.com' }))
    await renderPage()
    const details = screen.getByTestId('contact-details')

    expect(within(details).getByRole('link', { name: 'hello@example.com' })).toBeTruthy()
    expect(within(details).queryByText('Give us a call')).toBeNull()
    expect(within(details).queryByText('Stay connected')).toBeNull()
  })

  it('should hide the details block and keep the form when nothing is set (AC03)', async () => {
    await renderPage()

    expect(screen.queryByTestId('contact-details')).toBeNull()
    expect(form()).toBeTruthy()
    expect(screen.getByLabelText('Name')).toBeTruthy()
  })

  it('should show a plain link icon tile for a platform without its own icon', async () => {
    getSiteSettings.mockResolvedValue(
      settings({ socialLinks: [{ platform: 'github', url: 'https://github.com/acme' }] }),
    )
    await renderPage()

    expect(screen.getByRole('link', { name: 'GitHub' }).getAttribute('href')).toBe(
      'https://github.com/acme',
    )
  })

  it('should keep what the visitor types in the fields', async () => {
    await renderPage()
    const name = screen.getByLabelText('Name') as HTMLInputElement

    fireEvent.change(name, { target: { value: 'Alex' } })

    expect(name.value).toBe('Alex')
  })
})
