import type { SanitizedConfig } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

describe('sign-in limits (CMS-F01-S10-AC03)', () => {
  let config: SanitizedConfig

  beforeAll(async () => {
    // The full config is built so that every auth collection is checked, not only users.
    // Fake values: building the config does not connect to the database.
    vi.stubEnv('APP_ENV', 'local')
    vi.stubEnv('DATABASE_URL', 'postgresql://user:fake@127.0.0.1:5432/web_cms_test')
    vi.stubEnv('PAYLOAD_SECRET', 'x'.repeat(32))
    config = await (await import('@/payload.config')).default
  })

  afterAll(() => {
    vi.unstubAllEnvs()
  })

  // The numbers are written out here on purpose, so the test does not follow the constants.
  it('should lock an account for 10 minutes after 5 failed sign-ins', () => {
    const authCollections = config.collections.filter(
      (collection) => collection.auth && !collection.slug.startsWith('payload-'),
    )
    expect(authCollections.length).toBeGreaterThan(0)
    for (const collection of authCollections) {
      expect(collection.auth, collection.slug).toMatchObject({
        maxLoginAttempts: 5,
        lockTime: 600_000,
      })
    }
  })
})
