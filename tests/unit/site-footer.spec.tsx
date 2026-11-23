import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SiteFooter } from '@/components/SiteFooter'

const getSiteSettings = vi.hoisted(() => vi.fn())
vi.mock('@/lib/site-settings', () => ({ getSiteSettings }))

const empty = {
  siteName: 'Acme',
  logo: null,
  contactEmail: null,
  contactPhone: null,
  socialLinks: [],
}
const text = (value: string) => ({
  type: 'text',
  text: value,
  version: 1,
  format: 0,
  mode: 'normal',
  style: '',
  detail: 0,
})
const link = (url: string, label: string, newTab = false) => ({
  type: 'link',
  version: 3,
  fields: { linkType: 'custom', url, newTab },
  children: [text(label)],
  direction: 'ltr',
  format: '',
  indent: 0,
})
const footerWith = (...children: unknown[]) => ({
  root: {
    type: 'root',
    version: 1,
    direction: 'ltr',
    format: '',
    indent: 0,
    children: [
      { type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, children },
    ],
  },
})
const renderFooter = async () => render((await SiteFooter()) ?? <></>)

beforeEach(() => getSiteSettings.mockReset())

describe('site footer contact details (CMS-F07-S03-AC06)', () => {
  it('should show nothing at all when there are no details and no footer content', async () => {
    getSiteSettings.mockResolvedValue({ ...empty, footerContent: null })
    await renderFooter()

    expect(screen.queryByRole('contentinfo')).toBeNull()
  })

  it('should show only the email when the phone is empty', async () => {
    getSiteSettings.mockResolvedValue({
      ...empty,
      contactEmail: 'hi@acme.test',
      footerContent: null,
    })
    await renderFooter()

    expect(screen.getByRole('link', { name: 'hi@acme.test' }).getAttribute('href')).toBe(
      'mailto:hi@acme.test',
    )
    expect(screen.queryByRole('link', { name: /\d/ })).toBeNull()
  })

  it('should show only the phone, with a dialable link, when the email is empty', async () => {
    getSiteSettings.mockResolvedValue({
      ...empty,
      contactPhone: '+84 (28) 1234-5678',
      footerContent: null,
    })
    await renderFooter()

    expect(screen.getByRole('link', { name: '+84 (28) 1234-5678' }).getAttribute('href')).toBe(
      'tel:+842812345678',
    )
    expect(screen.queryByText(/@/)).toBeNull()
  })
})

describe('site footer content (CMS-F07-S05-AC03)', () => {
  it('should show the saved footer content', async () => {
    getSiteSettings.mockResolvedValue({ ...empty, footerContent: footerWith(text('Open 9 to 5')) })
    await renderFooter()

    expect(screen.getByRole('contentinfo').textContent).toContain('Open 9 to 5')
  })

  it('should keep a safe link and open it in a new tab safely', async () => {
    getSiteSettings.mockResolvedValue({
      ...empty,
      footerContent: footerWith(link('https://example.com', 'Our shop', true)),
    })
    await renderFooter()

    const anchor = screen.getByRole('link', { name: 'Our shop' })
    expect(anchor.getAttribute('href')).toBe('https://example.com')
    expect(anchor.getAttribute('target')).toBe('_blank')
    expect(anchor.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('should show the text of an unsafe link without a link', async () => {
    getSiteSettings.mockResolvedValue({
      ...empty,
      footerContent: footerWith(link('javascript:alert(1)', 'Click me')),
    })
    await renderFooter()

    expect(screen.getByText('Click me')).toBeTruthy()
    expect(screen.queryByRole('link')).toBeNull()
  })
})

describe('site footer social links (CMS-F07-S08-AC02)', () => {
  it('should show each social link with its platform name, opening safely in a new tab', async () => {
    getSiteSettings.mockResolvedValue({
      ...empty,
      footerContent: null,
      socialLinks: [
        { platform: 'github', url: 'https://github.com/acme' },
        { platform: 'other', url: 'https://acme.test' },
      ],
    })
    await renderFooter()

    const github = screen.getByRole('link', { name: 'GitHub' })
    expect(github.getAttribute('href')).toBe('https://github.com/acme')
    expect(github.getAttribute('target')).toBe('_blank')
    expect(github.getAttribute('rel')).toBe('noopener noreferrer')
    expect(screen.getByRole('link', { name: 'Website' }).getAttribute('href')).toBe(
      'https://acme.test',
    )
  })

  it('should show a footer with only social links when nothing else is set', async () => {
    getSiteSettings.mockResolvedValue({
      ...empty,
      footerContent: null,
      socialLinks: [{ platform: 'x', url: 'https://x.com/acme' }],
    })
    await renderFooter()

    expect(screen.getByRole('contentinfo')).toBeTruthy()
  })

  it('should show no social list when there are no links', async () => {
    getSiteSettings.mockResolvedValue({
      ...empty,
      contactEmail: 'hi@acme.test',
      footerContent: null,
      socialLinks: [],
    })
    await renderFooter()

    expect(screen.queryByRole('list', { name: 'Social links' })).toBeNull()
  })
})
