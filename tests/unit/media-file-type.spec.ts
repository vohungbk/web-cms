import type { CollectionBeforeOperationHook } from 'payload'
import { describe, expect, it } from 'vitest'

import { Media } from '@/collections/Media'
import { rejectDisallowedFileType } from '@/hooks/reject-disallowed-file-type'
import {
  ALLOWED_IMAGE_TYPES,
  detectImageType,
  FILE_TYPE_NOT_ALLOWED,
  isAllowedMimeType,
  validateFileContent,
} from '@/lib/validation/media-file-type'

const bytes = (...values: Array<number | string>) =>
  Uint8Array.from(
    values.flatMap((value) =>
      typeof value === 'string' ? [...value].map((char) => char.charCodeAt(0)) : [value],
    ),
  )

// The first bytes of each allowed format. Only the signature matters for the check.
const SAMPLES = {
  'image/jpeg': bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 'JFIF'),
  'image/png': bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 'IHDR'),
  'image/gif': bytes('GIF89a', 1, 0, 1, 0),
  'image/webp': bytes('RIFF', 0x24, 0, 0, 0, 'WEBPVP8 '),
  'image/avif': bytes(0, 0, 0, 0x1c, 'ftypavif', 0, 0, 0, 0, 'avifmif1'),
} as const

describe('media file type rules (CMS-F06-S03)', () => {
  describe('AC03: the allowed types are JPEG, PNG, WebP, AVIF and GIF', () => {
    it('should list exactly the five image types', () => {
      expect([...ALLOWED_IMAGE_TYPES].sort()).toEqual(Object.keys(SAMPLES).sort())
    })

    it('should use the same list for the collection', () => {
      const types = typeof Media.upload === 'object' ? Media.upload.mimeTypes : undefined
      expect(types).toEqual([...ALLOWED_IMAGE_TYPES])
    })
  })

  describe('AC07: an allowed type is accepted', () => {
    it.each(Object.entries(SAMPLES))('should accept a %s file', (type, sample) => {
      expect(detectImageType(sample)).toBe(type)
      expect(validateFileContent(sample)).toBe(true)
      expect(isAllowedMimeType(type)).toBe(true)
    })

    it('should ignore letter case in the browser type', () => {
      expect(isAllowedMimeType('IMAGE/PNG')).toBe(true)
    })
  })

  describe('AC04: SVG is rejected', () => {
    it('should reject SVG content', () => {
      const svg = bytes('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')
      expect(validateFileContent(svg)).toBe(FILE_TYPE_NOT_ALLOWED)
    })

    it('should reject the SVG type in the browser check', () => {
      expect(isAllowedMimeType('image/svg+xml')).toBe(false)
    })
  })

  describe('AC01: a disallowed type is rejected with a message', () => {
    it.each([
      ['plain text', bytes('hello world, this is not an image')],
      ['a PDF', bytes('%PDF-1.7 sample')],
      ['a Windows program', bytes('MZ', 0x90, 0, 3, 0)],
      ['HTML', bytes('<html><body>hi</body></html>')],
      ['a RIFF file that is not WebP', bytes('RIFF', 0x24, 0, 0, 0, 'WAVEfmt ')],
      ['an MP4 video', bytes(0, 0, 0, 0x1c, 'ftypmp42', 0, 0, 0, 0)],
      ['an empty file', new Uint8Array()],
    ])('should reject %s', (_name, content) => {
      expect(validateFileContent(content)).toBe(FILE_TYPE_NOT_ALLOWED)
    })

    it.each(['text/plain', 'application/pdf', 'video/mp4', '', undefined])(
      'should reject the browser type "%s"',
      (type) => {
        expect(isAllowedMimeType(type)).toBe(false)
      },
    )
  })

  describe('AC02: a misleading extension is rejected on the server', () => {
    const run = (name: string, mimetype: string, data: Uint8Array) =>
      (rejectDisallowedFileType as (args: unknown) => unknown)({
        args: { req: { file: { name, mimetype, data: Buffer.from(data), size: data.length } } },
        operation: 'create',
      })

    it('should reject text named .png even when the client says image/png', () => {
      expect(() => run('photo.png', 'image/png', bytes('just some text'))).toThrow(
        expect.objectContaining({
          name: 'ValidationError',
          data: { errors: [{ message: FILE_TYPE_NOT_ALLOWED, path: 'file' }] },
        }),
      )
    })

    it('should accept a real PNG named .jpg, because only the content counts', () => {
      expect(() => run('photo.jpg', 'image/jpeg', SAMPLES['image/png'])).not.toThrow()
    })

    it('should reject SVG content named .png', () => {
      expect(() => run('logo.png', 'image/png', bytes('<svg></svg>'))).toThrow()
    })
  })

  describe('AC05 and AC06: the server check runs before anything is stored', () => {
    it('should be registered as a beforeOperation hook on the Media collection', () => {
      expect(Media.hooks?.beforeOperation).toContain(rejectDisallowedFileType)
    })

    it('should let a request without a file pass untouched', () => {
      const args = { req: {} }
      const hook = rejectDisallowedFileType as CollectionBeforeOperationHook
      expect(hook({ args, operation: 'create' } as Parameters<typeof hook>[0])).toBe(args)
    })

    it('should check the type in the browser through the custom upload field', () => {
      expect(Media.admin?.components?.edit?.Upload).toBe('/components/MediaUpload#MediaUpload')
    })
  })
})
