import type { Access, GlobalConfig, CollectionConfig } from 'payload'
import { describe, expect, it } from 'vitest'

import { canManageContent } from '@/access/can-manage-content'
import { isAdministrator, roleOf } from '@/access/is-administrator'
import { readOwnUser } from '@/access/own-user'
import { Categories } from '@/collections/Categories'
import { ContactSubmissions } from '@/collections/ContactSubmissions'
import { Media } from '@/collections/Media'
import { Pages } from '@/collections/Pages'
import { Posts } from '@/collections/Posts'
import { Services } from '@/collections/Services'
import { Users } from '@/collections/Users'
import { SiteSettings } from '@/globals/SiteSettings'

const administrator = { id: 1, role: 'administrator' }
const editor = { id: 2, role: 'editor' }
const unknownRole = { id: 3, role: 'owner' }
const noRole = { id: 4 }

const as = (rule: unknown, user: unknown) =>
  (rule as Access)({ req: { user } } as Parameters<Access>[0])

describe('roleOf (CMS-F12-S03-AC01)', () => {
  it('should return the role of a known role only', () => {
    expect(roleOf(administrator)).toBe('administrator')
    expect(roleOf(editor)).toBe('editor')
    expect(roleOf(unknownRole)).toBeNull()
    expect(roleOf(noRole)).toBeNull()
    expect(roleOf(null)).toBeNull()
    expect(roleOf(undefined)).toBeNull()
  })
})

describe('access rules (CMS-F12-S03-AC01, AC02, AC03)', () => {
  it('should let only an administrator pass isAdministrator', () => {
    expect(as(isAdministrator, administrator)).toBe(true)
    expect(as(isAdministrator, editor)).toBe(false)
    expect(as(isAdministrator, unknownRole)).toBe(false)
    expect(as(isAdministrator, noRole)).toBe(false)
    expect(as(isAdministrator, null)).toBe(false)
  })

  it('should let an administrator and an editor pass canManageContent', () => {
    expect(as(canManageContent, administrator)).toBe(true)
    expect(as(canManageContent, editor)).toBe(true)
    expect(as(canManageContent, unknownRole)).toBe(false)
    expect(as(canManageContent, noRole)).toBe(false)
    expect(as(canManageContent, null)).toBe(false)
  })

  it('should let an editor read only their own user record', () => {
    expect(as(readOwnUser, administrator)).toBe(true)
    expect(as(readOwnUser, editor)).toEqual({ id: { equals: 2 } })
    expect(as(readOwnUser, unknownRole)).toBe(false)
    expect(as(readOwnUser, null)).toBe(false)
  })
})

describe('content collections (CMS-F12-S03-AC01)', () => {
  const collections: [string, CollectionConfig][] = [
    ['pages', Pages],
    ['posts', Posts],
    ['services', Services],
    ['categories', Categories],
  ]

  it.each(collections)('should let an editor manage %s', (_name, collection) => {
    for (const operation of ['create', 'read', 'update', 'delete'] as const) {
      expect(as(collection.access![operation], editor)).toBe(true)
      expect(as(collection.access![operation], null)).toBe(false)
    }
  })

  it.each(['create', 'update', 'delete'] as const)('should let an editor %s media', (operation) => {
    expect(as(Media.access![operation], editor)).toBe(true)
    expect(as(Media.access![operation], null)).toBe(false)
  })
})

describe('areas an editor must not reach (CMS-F12-S03-AC05)', () => {
  it.each(['read', 'update'] as const)('should refuse an editor to %s Site Settings', (op) => {
    expect(as((SiteSettings as GlobalConfig).access![op], editor)).toBe(false)
    expect(as((SiteSettings as GlobalConfig).access![op], administrator)).toBe(true)
  })

  it.each(['read', 'delete'] as const)(
    'should refuse an editor to %s contact submissions',
    (op) => {
      expect(as(ContactSubmissions.access![op], editor)).toBe(false)
      expect(as(ContactSubmissions.access![op], administrator)).toBe(true)
    },
  )

  it('should hide Users and Site Settings from an editor in the admin', () => {
    const hidden = (entity: CollectionConfig | GlobalConfig, user: unknown) =>
      (entity.admin!.hidden as (args: { user: unknown }) => boolean)({ user })

    for (const entity of [Users, SiteSettings]) {
      expect(hidden(entity, editor)).toBe(true)
      expect(hidden(entity, administrator)).toBe(false)
    }
  })
})

describe('role field access (CMS-F12-S03-AC01)', () => {
  const role = Users.fields.find((field) => 'name' in field && field.name === 'role') as {
    access: { create: unknown; update: unknown }
  }

  it.each(['create', 'update'] as const)('should let only an administrator %s a role', (op) => {
    expect(role.access[op]).toBe(isAdministrator)
    expect(as(role.access[op], editor)).toBe(false)
  })
})
