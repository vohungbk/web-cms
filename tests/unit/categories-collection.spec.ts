import type { Access, CollectionConfig, Field } from 'payload'
import { describe, expect, it, vi } from 'vitest'

import { canManageContent } from '@/access/can-manage-content'
import { Categories, validateCategorySlug } from '@/collections/Categories'
import {
  CATEGORY_NAME_MAX,
  CATEGORY_NAME_REQUIRED,
  CATEGORY_NAME_TOO_LONG,
  CATEGORY_SLUG_IN_USE,
  validateCategoryName,
} from '@/lib/validation/category'
import { SLUG_INVALID, SLUG_REQUIRED } from '@/lib/validation/page'

const OPERATIONS = ['create', 'read', 'update', 'delete'] as const

const check = (access: Access, user: unknown) => access({ req: { user } } as Parameters<Access>[0])

const field = (config: CollectionConfig, name: string) =>
  config.fields.find((f): f is Field & { name: string } => 'name' in f && f.name === name)

describe('categories collection (CMS-F11-S01, S02)', () => {
  it('should use the categories slug and show the name as the document name', () => {
    expect(Categories.slug).toBe('categories')
    expect(Categories.admin?.useAsTitle).toBe('name')
  })

  it('should list the name and the slug (S01-AC01)', () => {
    expect(Categories.admin?.defaultColumns).toEqual(['name', 'slug'])
  })

  it('should have Name and Slug fields only, so no tags are stored (S01-AC03, S02-AC02)', () => {
    expect(field(Categories, 'name')).toMatchObject({ type: 'text', required: true })
    expect(field(Categories, 'slug')).toMatchObject({ type: 'text', required: true, unique: true })
    expect(Categories.fields).toHaveLength(2)
  })

  it('should show a Cancel button in the editor (S02-AC04)', () => {
    expect(Categories.admin?.components?.edit?.beforeDocumentControls).toContain(
      '/components/CancelButton#CancelButton',
    )
  })
})

describe('categories access (CMS-F11-S01-AC02)', () => {
  it.each(OPERATIONS)('should require a signed-in user to %s', (operation) => {
    expect(Categories.access?.[operation]).toBe(canManageContent)
  })

  it.each(OPERATIONS)('should deny %s when there is no user', (operation) => {
    expect(check(Categories.access![operation] as Access, null)).toBe(false)
  })

  it.each(OPERATIONS)('should allow a signed-in administrator to %s', (operation) => {
    expect(check(Categories.access![operation] as Access, { id: 1, role: 'administrator' })).toBe(
      true,
    )
  })
})

describe('category name validation (CMS-F11-S03 V1)', () => {
  it.each(['', '   ', undefined, null])(
    'should return an error when the name is %j (S03-AC01)',
    (value) => {
      expect(validateCategoryName(value)).toBe(CATEGORY_NAME_REQUIRED)
    },
  )

  it('should accept a name of exactly 60 characters and reject 61 (S03-AC04)', () => {
    expect(validateCategoryName('a'.repeat(CATEGORY_NAME_MAX))).toBe(true)
    expect(validateCategoryName('a'.repeat(CATEGORY_NAME_MAX + 1))).toBe(CATEGORY_NAME_TOO_LONG)
  })

  it('should accept a normal name', () => {
    expect(validateCategoryName('News')).toBe(true)
  })
})

describe('category slug validation (CMS-F11-S03 V2)', () => {
  it('should return the required message when the slug is empty (S03-AC02)', async () => {
    expect(await validateCategorySlug('', { req: {} } as never)).toBe(SLUG_REQUIRED)
  })

  it.each(['My Page!', 'a/b', 'a--b'])('should reject the slug "%s" by format', async (slug) => {
    expect(await validateCategorySlug(slug, { req: {} } as never)).toBe(SLUG_INVALID)
  })

  it('should accept a valid unused slug (S03-AC06)', async () => {
    const count = vi.fn().mockResolvedValue({ totalDocs: 0 })
    expect(await validateCategorySlug('my-page', { req: { payload: { count } } } as never)).toBe(
      true,
    )
  })

  it('should allow a slug that pages reserve, because categories have no public URL', async () => {
    const count = vi.fn().mockResolvedValue({ totalDocs: 0 })
    expect(await validateCategorySlug('blog', { req: { payload: { count } } } as never)).toBe(true)
  })

  it('should return the in-use message when another category has the slug (S03-AC03)', async () => {
    const count = vi.fn().mockResolvedValue({ totalDocs: 1 })
    const result = await validateCategorySlug('news', { req: { payload: { count } } } as never)
    expect(result).toBe(CATEGORY_SLUG_IN_USE)
  })

  it('should leave the category being edited out of the in-use check', async () => {
    const count = vi.fn().mockResolvedValue({ totalDocs: 0 })
    await validateCategorySlug('news', { id: 7, req: { payload: { count } } } as never)
    expect(count).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { slug: { equals: 'news' }, id: { not_equals: 7 } },
      }),
    )
  })
})
