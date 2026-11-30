import type { Access, SanitizedConfig } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { isAdministrator } from '@/access/is-administrator'
import { readOwnUser } from '@/access/own-user'
import { Users } from '@/collections/Users'

const OPERATIONS = ['create', 'read', 'update', 'delete'] as const

const check = (access: Access, user: unknown) => access({ req: { user } } as Parameters<Access>[0])

describe('users collection access (CMS-F12-S03)', () => {
  it.each(['create', 'delete'] as const)('should limit %s to an administrator', (operation) => {
    expect(Users.access?.[operation]).toBe(isAdministrator)
    expect(check(Users.access![operation]!, null)).toBe(false)
    expect(check(Users.access![operation]!, { id: 1, role: 'editor' })).toBe(false)
    expect(check(Users.access![operation]!, { id: 1, role: 'administrator' })).toBe(true)
  })

  it.each(['read', 'update'] as const)('should limit %s to the own record for an editor', (op) => {
    expect(Users.access?.[op]).toBe(readOwnUser)
    expect(check(Users.access![op]!, null)).toBe(false)
    expect(check(Users.access![op]!, { id: 7, role: 'editor' })).toEqual({ id: { equals: 7 } })
    expect(check(Users.access![op]!, { id: 1, role: 'administrator' })).toBe(true)
  })
})

describe('Payload config access (CMS-F01-S07-AC06)', () => {
  let config: SanitizedConfig

  beforeAll(async () => {
    // Fake values: building the config does not connect to the database.
    vi.stubEnv('APP_ENV', 'local')
    vi.stubEnv('DATABASE_URL', 'postgresql://user:fake@127.0.0.1:5432/web_cms_test')
    vi.stubEnv('PAYLOAD_SECRET', 'x'.repeat(32))
    config = await (await import('@/payload.config')).default
  })

  afterAll(() => {
    vi.unstubAllEnvs()
  })

  // Payload fills in "any signed-in user" when access is left out, so a sanitized config cannot
  // show whether access was declared. Require every operation to use a rule from src/access,
  // so a new collection cannot go live without a decision. Add the rule there first.
  const rules = Object.values(
    import.meta.glob<Record<string, unknown>>('../../src/access/*.ts', { eager: true }),
  ).flatMap((module) => Object.values(module))

  it.each(OPERATIONS)(
    'should use a rule from src/access for %s on every collection',
    (operation) => {
      // Payload's own collections (payload-kv, payload-preferences, ...) keep their own rules.
      const outsideRules = config.collections
        .filter((collection) => !collection.slug.startsWith('payload-'))
        .filter((collection) => !rules.includes(collection.access?.[operation]))
        .map((collection) => collection.slug)
      expect(outsideRules).toEqual([])
    },
  )
})
