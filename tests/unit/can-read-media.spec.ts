import type { Access } from 'payload'
import { describe, expect, it } from 'vitest'

import { canReadMedia } from '@/access/can-read-media'

const check = (user: unknown, url?: string) =>
  canReadMedia({ req: { user, url } } as Parameters<Access>[0])

const ORIGIN = 'https://example.test'

describe('media read access (CMS-F07 logo on the public site)', () => {
  it('should let a signed-in administrator or editor read anything', () => {
    expect(check({ id: 1, role: 'editor' }, `${ORIGIN}/api/media`)).toBe(true)
  })

  it('should let a visitor open one image file', () => {
    expect(check(null, `${ORIGIN}/api/media/file/logo.png`)).toBe(true)
  })

  it.each([
    `${ORIGIN}/api/media`,
    `${ORIGIN}/api/media/12`,
    `${ORIGIN}/api/media/file/`,
    `${ORIGIN}/api/media/file/a/b.png`,
    `${ORIGIN}/api/pages/file/logo.png`,
  ])('should refuse a visitor for %s', (url) => {
    expect(check(null, url)).toBe(false)
  })

  it('should refuse a visitor when the request has no URL', () => {
    expect(check(null, undefined)).toBe(false)
  })
})
