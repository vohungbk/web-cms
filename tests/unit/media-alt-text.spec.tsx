import { render, screen } from '@testing-library/react'
import type { Access } from 'payload'
import { describe, expect, it } from 'vitest'

import { Media } from '@/collections/Media'
import { MediaImage } from '@/components/MediaImage'
import {
  ALT_TEXT_REQUIRED,
  ALT_TEXT_TOO_LONG,
  validateAltText,
} from '@/lib/validation/media-alt-text'
import nextConfig from '../../next.config'

const check = (access: Access, user: unknown) => access({ req: { user } } as Parameters<Access>[0])
const field = (name: string) =>
  Media.fields.find((item) => 'name' in item && item.name === name) as
    { required?: boolean; validate?: unknown; type: string } | undefined

describe('media alt text and caption fields (CMS-F06-S05)', () => {
  describe('AC01 and AC06: fields exist and caption is optional', () => {
    it('should have a required alt text field and an optional caption field', () => {
      expect(field('alt')).toMatchObject({ type: 'text', required: true })
      expect(field('caption')).toMatchObject({ type: 'text' })
      expect(field('caption')?.required).not.toBe(true)
    })
  })

  describe('AC02: an administrator can save changes', () => {
    it('should allow a signed-in administrator to update media', () => {
      expect(check(Media.access!.update!, { id: 1 })).toBe(true)
    })

    it('should deny a visitor with no session from updating media', () => {
      expect(check(Media.access!.update!, null)).toBe(false)
    })

    it('should keep delete closed for everyone', () => {
      expect(check(Media.access!.delete!, { id: 1 })).toBe(false)
    })
  })

  describe('AC04 and AC05: alt text is required, 150 characters at most', () => {
    it('should use the alt text rule as the field validator', () => {
      expect(field('alt')?.validate).toBe(validateAltText)
    })

    it.each([
      ['one character', 'a', true],
      ['150 characters', 'a'.repeat(150), true],
      ['150 characters with spaces around', ` ${'a'.repeat(150)} `, true],
      ['151 characters', 'a'.repeat(151), ALT_TEXT_TOO_LONG],
      ['undefined', undefined, ALT_TEXT_REQUIRED],
      ['null', null, ALT_TEXT_REQUIRED],
      ['an empty string', '', ALT_TEXT_REQUIRED],
      ['only spaces', '   ', ALT_TEXT_REQUIRED],
    ])('should give the right result for %s', (_label, value, expected) => {
      expect(validateAltText(value)).toBe(expected)
    })
  })
})

describe('MediaImage public output (CMS-F06-S05-AC03, S11)', () => {
  const media = {
    url: '/api/media/file/photo.png',
    alt: 'A red bicycle',
    caption: 'Our new bike',
    width: 4000,
    height: 3000,
  }

  it('should output the alt text on the image (S05-AC03)', () => {
    render(<MediaImage media={media} />)
    expect(screen.getByAltText('A red bicycle')).toBeTruthy()
  })

  it('should show the caption when there is one', () => {
    render(<MediaImage media={media} />)
    expect(screen.getByText('Our new bike').tagName).toBe('FIGCAPTION')
  })

  it('should show only the image when there is no caption', () => {
    render(<MediaImage media={{ ...media, caption: null }} />)
    expect(screen.queryByRole('figure')).toBeNull()
  })

  it('should serve resized copies and never the original file (S11-AC01, AC02)', () => {
    render(<MediaImage media={media} />)
    const image = screen.getByAltText('A red bicycle')
    const sources = [image.getAttribute('src'), image.getAttribute('srcset')].join(' ')
    expect(sources).toContain('/_next/image?')
    expect(image.getAttribute('sizes')).toBeTruthy()
  })

  it('should render nothing when the file has no URL or size', () => {
    const { container } = render(<MediaImage media={{ ...media, url: null }} />)
    expect(container.innerHTML).toBe('')
  })
})

describe('image delivery config (CMS-F06-S11)', () => {
  it('should allow optimized images from Vercel Blob and from local media', () => {
    expect(nextConfig.images?.remotePatterns).toContainEqual(
      expect.objectContaining({ hostname: '*.public.blob.vercel-storage.com' }),
    )
    expect(nextConfig.images?.localPatterns).toContainEqual(
      expect.objectContaining({ pathname: '/api/media/file/**' }),
    )
  })
})
