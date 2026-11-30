import type { Access, CollectionConfig, Field } from 'payload'
import { describe, expect, it } from 'vitest'

import { canManageContent } from '@/access/can-manage-content'
import { PAGE_LOCK_SECONDS, Pages } from '@/collections/Pages'
import {
  validateCanonicalUrl,
  validateSeoDescription,
  validateSeoTitle,
} from '@/lib/validation/page'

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

describe('pages SEO fields (CMS-F08-S04, S05, S07)', () => {
  const seo = field(Pages, 'seo') as unknown as { type: string; fields: Field[] }
  const inner = (name: string) =>
    seo.fields.find((f): f is Field & { name: string } => 'name' in f && f.name === name)

  it('should group the title, description and canonical URL as optional fields', () => {
    expect(seo.type).toBe('group')
    for (const name of ['title', 'description', 'canonicalUrl']) {
      expect(inner(name)).toBeDefined()
      expect(inner(name)).not.toMatchObject({ required: true })
    }
  })

  it('should take an optional SEO image from the media library (CMS-F08-S06-AC01)', () => {
    expect(inner('image')).toMatchObject({ type: 'upload', relationTo: 'media' })
    expect(inner('image')).not.toMatchObject({ required: true })
  })

  it('should tell the administrator that empty fields use the Site Settings defaults (S10-AC01)', () => {
    expect((seo as unknown as { admin: { description: string } }).admin.description).toMatch(
      /Site Settings/,
    )
  })

  it('should validate each field with the shared rules so the browser and the server agree', () => {
    expect(inner('title')).toMatchObject({ validate: validateSeoTitle })
    expect(inner('description')).toMatchObject({ validate: validateSeoDescription })
    expect(inner('canonicalUrl')).toMatchObject({ validate: validateCanonicalUrl })
  })
})

describe('pages collection access (CMS-F02-S01-AC02)', () => {
  it.each(OPERATIONS)('should require a signed-in user to %s', (operation) => {
    expect(Pages.access?.[operation]).toBe(canManageContent)
  })

  it.each(OPERATIONS)('should deny %s when there is no user', (operation) => {
    expect(check(Pages.access![operation] as Access, null)).toBe(false)
  })

  it('should allow a signed-in administrator to read', () => {
    expect(
      check(Pages.access!.read as Access, {
        id: 1,
        email: 'admin@example.test',
        role: 'administrator',
      }),
    ).toBe(true)
  })
})
