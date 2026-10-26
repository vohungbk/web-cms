import type { SanitizedConfig } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { SESSION_LIFETIME_SECONDS } from '@/lib/session'

describe('session lifetime (CMS-F01-S09-AC02)', () => {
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

  it('should be 2 hours', () => {
    expect(SESSION_LIFETIME_SECONDS).toBe(7200)
  })

  it('should end the session of every auth collection after that time', () => {
    const authCollections = config.collections.filter(
      (collection) => collection.auth && !collection.slug.startsWith('payload-'),
    )
    expect(authCollections.length).toBeGreaterThan(0)
    for (const collection of authCollections) {
      expect(collection.auth, collection.slug).toMatchObject({
        tokenExpiration: SESSION_LIFETIME_SECONDS,
      })
    }
  })
})
