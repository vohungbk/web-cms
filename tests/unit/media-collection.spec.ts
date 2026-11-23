import type { Access } from 'payload'
import { describe, expect, it } from 'vitest'

import { Media } from '@/collections/Media'

const check = (access: Access, user: unknown) => access({ req: { user } } as Parameters<Access>[0])
const admin = { id: 1, email: 'admin@example.test' }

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

  it.each(['create', 'update', 'delete'] as const)(
    'should deny %s for everyone until its story opens it',
    (operation) => {
      expect(check(Media.access![operation]!, admin)).toBe(false)
      expect(check(Media.access![operation]!, null)).toBe(false)
    },
  )
})
