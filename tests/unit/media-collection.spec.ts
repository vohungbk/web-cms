import type { Access } from 'payload'
import { describe, expect, it } from 'vitest'

import { Media } from '@/collections/Media'

const check = (access: Access, user: unknown) => access({ req: { user } } as Parameters<Access>[0])
const admin = { id: 1, email: 'admin@example.test', role: 'administrator' }

describe('media collection (CMS-F06-S01)', () => {
  it('should show the file name and a thumbnail in the library (AC01)', () => {
    expect(Media.slug).toBe('media')
    expect(Media.admin).toMatchObject({ useAsTitle: 'filename' })
    expect(Media.admin?.defaultColumns).toContain('filename')
    expect(Media.upload).toMatchObject({
      adminThumbnail: 'thumbnail',
      imageSizes: [expect.objectContaining({ name: 'thumbnail' })],
    })
  })

  it('should allow a signed-in administrator to read media (AC02)', () => {
    expect(check(Media.access!.read!, admin)).toBe(true)
  })

  it('should deny a visitor with no session from reading media (S12-AC05)', () => {
    expect(check(Media.access!.read!, null)).toBe(false)
  })

  it('should allow a signed-in administrator to upload (S02-AC01)', () => {
    expect(check(Media.access!.create!, admin)).toBe(true)
  })

  it('should deny a visitor with no session from uploading (S02-AC01)', () => {
    expect(check(Media.access!.create!, null)).toBe(false)
  })

  it('should accept only image types and never SVG (S02 guard)', () => {
    const types = typeof Media.upload === 'object' ? (Media.upload.mimeTypes ?? []) : []
    expect(types.length).toBeGreaterThan(0)
    expect(types.every((type) => type.startsWith('image/'))).toBe(true)
    expect(types).not.toContain('image/svg+xml')
  })

  it('should allow a signed-in administrator to delete (S07-AC01)', () => {
    expect(check(Media.access!.delete!, admin)).toBe(true)
  })

  it('should deny a visitor with no session from deleting (S07-AC01)', () => {
    expect(check(Media.access!.delete!, null)).toBe(false)
  })

  it('should add Cancel and the save redirect to Media Detail (S06-AC02)', () => {
    expect(Media.admin?.components?.edit?.beforeDocumentControls).toEqual([
      '/components/CancelButton#CancelButton',
      '/components/MediaSaveRedirect#MediaSaveRedirect',
    ])
  })
})
