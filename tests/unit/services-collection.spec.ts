import type { Access, CollectionConfig, Field } from 'payload'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }))

vi.mock('next/cache', () => ({ revalidatePath }))

import { canManageContent } from '@/access/can-manage-content'
import { Services, validateServiceSlug } from '@/collections/Services'
import {
  revalidateAfterServiceChange,
  revalidateAfterServiceDelete,
} from '@/hooks/revalidate-services'
import {
  SERVICE_SORT_ORDER_INVALID,
  SERVICE_SUMMARY_MAX,
  SERVICE_SUMMARY_REQUIRED,
  SERVICE_SUMMARY_TOO_LONG,
  SERVICE_TITLE_REQUIRED,
  validateServiceSortOrder,
  validateServiceSummary,
  validateServiceTitle,
} from '@/lib/validation/service'
import { SLUG_INVALID, SLUG_REQUIRED } from '@/lib/validation/page'

const OPERATIONS = ['create', 'read', 'update', 'delete'] as const

const check = (access: Access, user: unknown) => access({ req: { user } } as Parameters<Access>[0])

const field = (config: CollectionConfig, name: string) =>
  config.fields.find((f): f is Field & { name: string } => 'name' in f && f.name === name)

describe('services collection (CMS-F05-S01, S02)', () => {
  it('should use the services slug and show the title as the document name', () => {
    expect(Services.slug).toBe('services')
    expect(Services.admin?.useAsTitle).toBe('title')
  })

  it('should list title, featured flag and sort order (S01-AC01)', () => {
    expect(Services.admin?.defaultColumns).toEqual(['title', 'isFeatured', 'sortOrder'])
  })

  it('should order by sort order and break ties by title (S01-AC02, Q3)', () => {
    expect(Services.defaultSort).toEqual(['sortOrder', 'title'])
  })

  it('should have Title, Slug, Summary and Description fields (S02-AC02)', () => {
    expect(field(Services, 'title')).toMatchObject({ type: 'text', required: true })
    expect(field(Services, 'slug')).toMatchObject({ type: 'text', required: true, unique: true })
    expect(field(Services, 'summary')).toMatchObject({ type: 'textarea', required: true })
    expect(field(Services, 'description')).toMatchObject({ type: 'richText' })
  })

  it('should have an optional image field that points at Media (S06-AC01)', () => {
    expect(field(Services, 'image')).toMatchObject({ type: 'upload', relationTo: 'media' })
    expect(field(Services, 'image')).not.toHaveProperty('required', true)
  })

  it('should default the sort order to 0 and the featured flag to unchecked (Q3, F7)', () => {
    expect(field(Services, 'sortOrder')).toMatchObject({ type: 'number', defaultValue: 0 })
    expect(field(Services, 'isFeatured')).toMatchObject({ type: 'checkbox', defaultValue: false })
  })

  it('should have no draft state and no trash, so a delete is permanent (S08-AC04, Q1, Q2)', () => {
    expect(Services.versions).toBeFalsy()
    expect(Services.trash).toBeFalsy()
  })
})

describe('services access (CMS-F05-S10)', () => {
  it.each(OPERATIONS)('should require a signed-in user to %s', (operation) => {
    expect(Services.access?.[operation]).toBe(canManageContent)
  })

  it.each(OPERATIONS)('should deny %s when there is no user (S10-AC01)', (operation) => {
    expect(check(Services.access![operation] as Access, null)).toBe(false)
  })

  it.each(OPERATIONS)('should allow a signed-in administrator to %s (S10-AC02)', (operation) => {
    expect(
      check(Services.access![operation] as Access, {
        id: 1,
        email: 'a@example.test',
        role: 'administrator',
      }),
    ).toBe(true)
  })
})

describe('service validation (CMS-F05 V1 to V4)', () => {
  it('should return an error when the title is empty or spaces only', () => {
    expect(validateServiceTitle('')).toBe(SERVICE_TITLE_REQUIRED)
    expect(validateServiceTitle('   ')).toBe(SERVICE_TITLE_REQUIRED)
    expect(validateServiceTitle(undefined)).toBe(SERVICE_TITLE_REQUIRED)
  })

  it('should accept a filled title', () => {
    expect(validateServiceTitle('Web design')).toBe(true)
  })

  it('should return an error when the summary is missing (Q4)', () => {
    expect(validateServiceSummary('')).toBe(SERVICE_SUMMARY_REQUIRED)
    expect(validateServiceSummary(null)).toBe(SERVICE_SUMMARY_REQUIRED)
  })

  it('should return an error when the summary is spaces only (S03-AC04)', () => {
    expect(validateServiceSummary('   ')).toBe(SERVICE_SUMMARY_REQUIRED)
  })

  it('should return the required message when the slug is empty (S03-AC02)', async () => {
    expect(await validateServiceSlug('', { req: {} } as never)).toBe(SLUG_REQUIRED)
    expect(await validateServiceSlug(undefined, { req: {} } as never)).toBe(SLUG_REQUIRED)
  })

  it('should accept a summary of exactly 300 characters and reject 301', () => {
    expect(validateServiceSummary('a'.repeat(SERVICE_SUMMARY_MAX))).toBe(true)
    expect(validateServiceSummary('a'.repeat(SERVICE_SUMMARY_MAX + 1))).toBe(
      SERVICE_SUMMARY_TOO_LONG,
    )
  })

  it.each([0, 1, -3, 100])('should accept the whole number %s as sort order', (value) => {
    expect(validateServiceSortOrder(value)).toBe(true)
  })

  it.each([1.5, 'abc', null, undefined, Number.NaN])(
    'should return an error when the sort order is %s',
    (value) => {
      expect(validateServiceSortOrder(value)).toBe(SERVICE_SORT_ORDER_INVALID)
    },
  )

  it.each(['My Page!', 'a/b', '', 'a--b'])(
    'should reject the slug "%s" by format',
    async (slug) => {
      const result = await validateServiceSlug(slug, { req: {} } as never)
      expect(result).not.toBe(true)
    },
  )

  it('should return the format message for an invalid slug', async () => {
    expect(await validateServiceSlug('a/b', { req: {} } as never)).toBe(SLUG_INVALID)
  })

  it('should allow a slug that is reserved for pages, because services live under /services', async () => {
    const count = vi.fn().mockResolvedValue({ totalDocs: 0 })
    const result = await validateServiceSlug('blog', { req: { payload: { count } } } as never)
    expect(result).toBe(true)
  })

  it('should return the in-use message when another service has the slug', async () => {
    const count = vi.fn().mockResolvedValue({ totalDocs: 1 })
    const result = await validateServiceSlug('seo', { req: { payload: { count } } } as never)
    expect(result).toMatch(/already used by another service/)
  })
})

describe('service revalidate hooks (CMS-F05-S09, R9)', () => {
  beforeEach(() => revalidatePath.mockReset())

  type ChangeArgs = Parameters<typeof revalidateAfterServiceChange>[0]
  type DeleteArgs = Parameters<typeof revalidateAfterServiceDelete>[0]

  it('should refresh every public page when a service is created or edited (AC01 to AC03)', () => {
    revalidateAfterServiceChange({ doc: { slug: 'seo' } } as unknown as ChangeArgs)
    expect(revalidatePath).toHaveBeenCalledWith('/', 'layout')
  })

  it('should refresh the sitemap when a service is created, edited or deleted (PUB-F09-S08-AC04, AC05)', () => {
    revalidateAfterServiceChange({ doc: { slug: 'seo' } } as unknown as ChangeArgs)
    revalidateAfterServiceDelete({ doc: { slug: 'seo' } } as unknown as DeleteArgs)
    expect(revalidatePath.mock.calls.filter(([path]) => path === '/sitemap.xml')).toHaveLength(2)
  })

  it('should refresh every public page when a service is deleted (AC01 to AC03)', () => {
    revalidateAfterServiceDelete({ doc: { slug: 'seo' } } as unknown as DeleteArgs)
    expect(revalidatePath).toHaveBeenCalledWith('/', 'layout')
  })

  it('should not fail the save when there is no Next.js cache to refresh', () => {
    revalidatePath.mockImplementationOnce(() => {
      throw new Error('Invariant: static generation store missing')
    })
    const doc = { id: 1 }

    expect(revalidateAfterServiceChange({ doc } as unknown as ChangeArgs)).toBe(doc)
  })

  it('should return the saved document unchanged', () => {
    const doc = { id: 1 }
    expect(revalidateAfterServiceChange({ doc } as unknown as ChangeArgs)).toBe(doc)
    expect(revalidateAfterServiceDelete({ doc } as unknown as DeleteArgs)).toBe(doc)
  })
})
