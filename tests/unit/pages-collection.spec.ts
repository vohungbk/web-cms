import type { Access, CollectionConfig, Field } from 'payload'
import { describe, expect, it } from 'vitest'

import { isAuthenticated } from '@/access/is-authenticated'
import { PAGE_LOCK_SECONDS, Pages } from '@/collections/Pages'

const OPERATIONS = ['create', 'read', 'update', 'delete'] as const

const check = (access: Access, user: unknown) => access({ req: { user } } as Parameters<Access>[0])

const field = (config: CollectionConfig, name: string) =>
  config.fields.find((f): f is Field & { name: string } => 'name' in f && f.name === name)

describe('pages collection (CMS-F02-S01)', () => {
  it('should use the pages slug and show the title as the document name', () => {
    expect(Pages.slug).toBe('pages')
    expect(Pages.admin?.useAsTitle).toBe('title')
  })

  it('should list title, slug, publication state and updated time (AC01)', () => {
    expect(Pages.admin?.defaultColumns).toEqual(['title', 'slug', '_status', 'updatedAt'])
  })

  it('should keep a draft state so a page can be filtered by publication state (AC05)', () => {
    expect(Pages.versions).toMatchObject({ drafts: { validate: true } })
  })

  it('should delete for good, with no trash or restore (CMS-F02-S07-AC05)', () => {
    expect(Pages.trash).toBeFalsy()
  })

  it('should lock a page for 5 minutes while an administrator edits it (CMS-F02-S10-AC03)', () => {
    expect(PAGE_LOCK_SECONDS).toBe(300)
    expect(Pages.lockDocuments).toEqual({ duration: 300 })
  })

  it('should search by title only (AC03)', () => {
    expect(Pages.admin?.listSearchableFields).toEqual(['title'])
  })

  it('should require a title and a unique slug', () => {
    expect(field(Pages, 'title')).toMatchObject({ type: 'text', required: true })
    expect(field(Pages, 'slug')).toMatchObject({ type: 'text', required: true, unique: true })
  })

  it('should take an optional image from the media library (CMS-F06-S08-AC01)', () => {
    expect(field(Pages, 'featuredImage')).toMatchObject({ type: 'upload', relationTo: 'media' })
    expect(field(Pages, 'featuredImage')).not.toMatchObject({ required: true })
  })
})

describe('pages collection access (CMS-F02-S01-AC02)', () => {
  it.each(OPERATIONS)('should require a signed-in user to %s', (operation) => {
    expect(Pages.access?.[operation]).toBe(isAuthenticated)
  })

  it.each(OPERATIONS)('should deny %s when there is no user', (operation) => {
    expect(check(Pages.access![operation] as Access, null)).toBe(false)
  })

  it('should allow a signed-in administrator to read', () => {
    expect(check(Pages.access!.read as Access, { id: 1, email: 'admin@example.test' })).toBe(true)
  })
})
