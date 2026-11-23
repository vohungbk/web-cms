import type { CollectionBeforeOperationHook } from 'payload'
import { describe, expect, it } from 'vitest'

import { Media } from '@/collections/Media'
import { rejectOversizedFile } from '@/hooks/reject-oversized-file'
import {
  FILE_TOO_LARGE,
  isWithinSizeLimit,
  MAX_FILE_SIZE_BYTES,
  validateFileSize,
} from '@/lib/validation/media-file-size'

const MB = 1024 * 1024

const run = (size: number, operation: 'create' | 'update' | 'read' = 'create') =>
  (rejectOversizedFile as (args: unknown) => unknown)({
    args: { req: { file: { name: 'photo.png', data: Buffer.alloc(size), size } } },
    operation,
  })

describe('media file size rule (CMS-F06-S04)', () => {
  describe('AC02: the maximum file size is 5 MB', () => {
    it('should set the limit to 5 MB', () => {
      expect(MAX_FILE_SIZE_BYTES).toBe(5 * MB)
    })

    it('should accept a file of exactly 5 MB', () => {
      expect(isWithinSizeLimit(5 * MB)).toBe(true)
      expect(validateFileSize(5 * MB)).toBe(true)
    })

    it('should reject a file one byte over 5 MB', () => {
      expect(validateFileSize(5 * MB + 1)).toBe(FILE_TOO_LARGE)
    })

    it('should reject a file of 6 MB', () => {
      expect(isWithinSizeLimit(6 * MB)).toBe(false)
      expect(validateFileSize(6 * MB)).toBe(FILE_TOO_LARGE)
    })
  })

  describe('AC05: a file within the limit is accepted', () => {
    it.each([0, 1, 1024, MB, 5 * MB - 1])('should accept %i bytes', (size) => {
      expect(validateFileSize(size)).toBe(true)
    })
  })

  describe('AC01 and AC03: the server rejects an oversized file with a message', () => {
    it('should throw a validation error with the message for a 6 MB file', () => {
      expect(() => run(6 * MB)).toThrow(
        expect.objectContaining({
          name: 'ValidationError',
          data: { errors: [{ message: FILE_TOO_LARGE, path: 'file' }] },
        }),
      )
    })

    it('should reject an oversized file on update too', () => {
      expect(() => run(6 * MB, 'update')).toThrow()
    })

    it('should not throw for a file of exactly 5 MB', () => {
      expect(() => run(5 * MB)).not.toThrow()
    })

    it('should measure the bytes received, not the size the client reports', () => {
      const hook = rejectOversizedFile as (args: unknown) => unknown
      const file = { name: 'photo.png', data: Buffer.alloc(6 * MB), size: 10 }
      expect(() => hook({ args: { req: { file } }, operation: 'create' })).toThrow()
    })
  })

  describe('AC04: the check runs before anything is stored', () => {
    it('should be registered as a beforeOperation hook on the Media collection', () => {
      expect(Media.hooks?.beforeOperation).toContain(rejectOversizedFile)
    })

    it('should let a request without a file pass untouched', () => {
      const args = { req: {} }
      const hook = rejectOversizedFile as CollectionBeforeOperationHook
      expect(hook({ args, operation: 'create' } as Parameters<typeof hook>[0])).toBe(args)
    })

    it('should ignore operations that do not upload a file', () => {
      expect(() => run(6 * MB, 'read')).not.toThrow()
    })
  })
})
