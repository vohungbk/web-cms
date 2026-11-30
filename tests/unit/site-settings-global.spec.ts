import type { Access, Field } from 'payload'
import { describe, expect, it, vi } from 'vitest'

import { isAdministrator } from '@/access/is-administrator'
import { revalidateAfterSettingsChange } from '@/hooks/revalidate-site-settings'
import {
  validateContactEmail,
  validateContactPhone,
  validateDefaultSeoDescription,
  validateDefaultSeoTitle,
  validateSocialLinkUrl,
} from '@/lib/validation/site-settings'
import { SETTINGS_LOCK_SECONDS, SiteSettings } from '@/globals/SiteSettings'

const revalidatePath = vi.hoisted(() => vi.fn())
vi.mock('next/cache', () => ({ revalidatePath }))

const check = (access: Access, user: unknown) => access({ req: { user } } as Parameters<Access>[0])
const field = (name: string) =>
  SiteSettings.fields.find((f): f is Field & { name: string } => 'name' in f && f.name === name)

describe('site settings global (CMS-F07)', () => {
  it('should have the Site name, Tagline and Logo fields (S02-AC01)', () => {
    expect(field('siteName')).toMatchObject({ type: 'text', required: true })
    expect(field('tagline')).toMatchObject({ type: 'text' })
    expect(field('tagline')).not.toMatchObject({ required: true })
    expect(field('logo')).toMatchObject({ type: 'upload', relationTo: 'media' })
    expect(field('logo')).not.toMatchObject({ required: true })
  })

  it('should have optional Contact email, Contact phone and Footer content fields (S03-AC01, S05-AC01)', () => {
    expect(field('contactEmail')).toMatchObject({ type: 'email', validate: validateContactEmail })
    expect(field('contactPhone')).toMatchObject({ type: 'text', validate: validateContactPhone })
    expect(field('footerContent')).toMatchObject({ type: 'richText' })
    for (const name of ['contactEmail', 'contactPhone', 'footerContent']) {
      expect(field(name)).not.toMatchObject({ required: true })
    }
  })

  it('should have a Social links list with a platform and a URL per row (S04-AC01, AC05)', () => {
    const links = field('socialLinks') as Field & { fields: Array<Field & { name: string }> }
    const platform = links.fields.find((f) => f.name === 'platform') as Field & {
      options: Array<{ value: string }>
      required?: boolean
    }
    const url = links.fields.find((f) => f.name === 'url')

    expect(links).toMatchObject({ type: 'array' })
    expect(platform.options.map((o) => o.value)).toEqual([
      'facebook',
      'instagram',
      'linkedin',
      'x',
      'youtube',
      'github',
      'other',
    ])
    expect(platform.required).toBe(true)
    expect(url).toMatchObject({ type: 'text', required: true, validate: validateSocialLinkUrl })
  })

  it('should have optional Default social image, SEO title and SEO description fields (S06)', () => {
    expect(field('defaultSocialImage')).toMatchObject({ type: 'upload', relationTo: 'media' })
    expect(field('defaultSeoTitle')).toMatchObject({
      type: 'text',
      validate: validateDefaultSeoTitle,
    })
    expect(field('defaultSeoDescription')).toMatchObject({
      type: 'textarea',
      validate: validateDefaultSeoDescription,
    })
    for (const name of ['defaultSocialImage', 'defaultSeoTitle', 'defaultSeoDescription']) {
      expect(field(name)).not.toMatchObject({ required: true })
    }
  })

  it('should allow only read and update, with no create or delete (spec 2.1)', () => {
    expect(Object.keys(SiteSettings.access ?? {}).sort()).toEqual(['read', 'update'])
  })

  it.each(['read', 'update'] as const)('should require a signed-in user to %s (S01-AC04)', (op) => {
    expect(SiteSettings.access?.[op]).toBe(isAdministrator)
    expect(check(SiteSettings.access![op] as Access, null)).toBe(false)
    expect(check(SiteSettings.access![op] as Access, { id: 1, role: 'administrator' })).toBe(true)
  })

  it('should lock settings for 5 minutes while an administrator edits (S10-AC03)', () => {
    expect(SETTINGS_LOCK_SECONDS).toBe(300)
    expect(SiteSettings.lockDocuments).toEqual({ duration: 300 })
  })

  it('should refresh every public page after a save (S07-AC02)', () => {
    const doc = { siteName: 'Acme' }
    const result = revalidateAfterSettingsChange({ doc } as Parameters<
      typeof revalidateAfterSettingsChange
    >[0])

    expect(revalidatePath).toHaveBeenCalledWith('/', 'layout')
    expect(result).toBe(doc)
  })

  it('should not fail the save when there is no Next.js cache to refresh', () => {
    revalidatePath.mockImplementationOnce(() => {
      throw new Error('Invariant: static generation store missing')
    })
    const doc = { siteName: 'Acme' }

    expect(
      revalidateAfterSettingsChange({ doc } as Parameters<typeof revalidateAfterSettingsChange>[0]),
    ).toBe(doc)
  })
})
