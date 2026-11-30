import type { Access, CollectionConfig, Field } from 'payload'
import { describe, expect, it } from 'vitest'

import { canManageContent } from '@/access/can-manage-content'
import { POST_LOCK_SECONDS, Posts } from '@/collections/Posts'
import { validateSeoDescription, validateSeoTitle, validateTitle } from '@/lib/validation/page'
import { validatePostAuthor, validatePostExcerpt } from '@/lib/validation/post'

const OPERATIONS = ['create', 'read', 'update', 'delete'] as const

const check = (access: Access, user: unknown) => access({ req: { user } } as Parameters<Access>[0])

const field = (config: CollectionConfig, name: string) =>
  config.fields.find((f): f is Field & { name: string } => 'name' in f && f.name === name)

describe('posts SEO fields (PUB-F05-S07)', () => {
  const seo = field(Posts, 'seo') as unknown as { type: string; fields: Field[] }
  const inner = (name: string) =>
    seo.fields.find((f): f is Field & { name: string } => 'name' in f && f.name === name)

  it('should group an optional SEO title, description and image', () => {
    expect(seo.type).toBe('group')
    for (const name of ['title', 'description', 'image']) {
      expect(inner(name)).toBeDefined()
      expect(inner(name)).not.toMatchObject({ required: true })
    }
    expect(inner('image')).toMatchObject({ type: 'upload', relationTo: 'media' })
  })

  it('should validate the SEO title and description with the shared rules', () => {
    expect(inner('title')).toMatchObject({ validate: validateSeoTitle })
    expect(inner('description')).toMatchObject({ validate: validateSeoDescription })
  })
})

describe('posts collection (CMS-F04-S01)', () => {
  it('should use the posts slug and show the title as the document name', () => {
    expect(Posts.slug).toBe('posts')
    expect(Posts.admin?.useAsTitle).toBe('title')
  })

  it('should list title, slug, publication state and published date (AC01)', () => {
    expect(Posts.admin?.defaultColumns).toEqual(['title', 'slug', '_status', 'publishedAt'])
  })

  it('should search by title only (AC03)', () => {
    expect(Posts.admin?.listSearchableFields).toEqual(['title'])
  })

  it('should keep a draft state so posts can be filtered by publication state (AC05)', () => {
    expect(Posts.versions).toMatchObject({ drafts: { validate: true } })
  })

  it('should have a published date field to sort by (AC04)', () => {
    expect(field(Posts, 'publishedAt')).toMatchObject({ type: 'date' })
  })
})

describe('posts fields (CMS-F04-S02, S05)', () => {
  it('should require a title, a unique slug and an excerpt (S02-AC02)', () => {
    expect(field(Posts, 'title')).toMatchObject({ type: 'text', required: true })
    expect(field(Posts, 'slug')).toMatchObject({ type: 'text', required: true, unique: true })
    expect(field(Posts, 'excerpt')).toMatchObject({ type: 'textarea', required: true })
  })

  it('should have a rich text content field (S02-AC02)', () => {
    expect(field(Posts, 'content')).toMatchObject({ type: 'richText' })
  })

  it('should check the title and the excerpt with the post rules (S03-AC01, S04-AC03)', () => {
    expect(field(Posts, 'title')).toMatchObject({ validate: validateTitle })
    expect(field(Posts, 'excerpt')).toMatchObject({ validate: validatePostExcerpt })
  })

  it('should not require content in the field itself, so a draft can stay empty (S04-AC01)', () => {
    expect(field(Posts, 'content')).not.toMatchObject({ required: true })
    expect(field(Posts, 'content')).toHaveProperty('validate')
  })

  it('should take an optional featured image from the media library (S05-AC01)', () => {
    expect(field(Posts, 'featuredImage')).toMatchObject({ type: 'upload', relationTo: 'media' })
    expect(field(Posts, 'featuredImage')).not.toMatchObject({ required: true })
  })

  it('should have an optional author checked by the author rule (S05-AC02, AC03)', () => {
    expect(field(Posts, 'author')).toMatchObject({ type: 'text', validate: validatePostAuthor })
    expect(field(Posts, 'author')).not.toMatchObject({ required: true })
  })
})

describe('posts categories (CMS-F11-S04)', () => {
  it('should take many categories from the categories collection (S04-AC01, AC03)', () => {
    expect(field(Posts, 'categories')).toMatchObject({
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
    })
  })

  it('should not require a category, so a post can have none (S04-AC02, AC04)', () => {
    const categories = field(Posts, 'categories')
    expect(categories).not.toMatchObject({ required: true })
    expect(categories).not.toHaveProperty('minRows')
    expect(categories).not.toHaveProperty('validate')
  })
})

describe('posts access and locking (CMS-F04-S10, S11, S12)', () => {
  it.each(OPERATIONS)('should allow %s for a signed-in administrator (S11-AC03)', (operation) => {
    expect(Posts.access?.[operation]).toBe(canManageContent)
    expect(check(Posts.access![operation]!, { id: 1, role: 'administrator' })).toBe(true)
  })

  it.each(OPERATIONS)('should deny %s without a session (S11-AC01, AC02)', (operation) => {
    expect(check(Posts.access![operation]!, null)).toBe(false)
    expect(check(Posts.access![operation]!, undefined)).toBe(false)
  })

  it('should delete for good, with no trash or restore (S10-AC03)', () => {
    expect(Posts.trash).toBeFalsy()
  })

  it('should lock a post for 5 minutes while an administrator edits it (S12-AC03)', () => {
    expect(POST_LOCK_SECONDS).toBe(300)
    expect(Posts.lockDocuments).toEqual({ duration: 300 })
  })

  it('should add a Cancel button to the editor (S07-AC03)', () => {
    expect(Posts.admin?.components?.edit?.beforeDocumentControls).toContain(
      '/components/CancelButton#CancelButton',
    )
  })
})
