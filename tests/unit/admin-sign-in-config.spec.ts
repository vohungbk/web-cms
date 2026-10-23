import type { SanitizedConfig } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

describe('Payload config (admin Sign In)', () => {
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

  const usersAuth = () => config.collections.find((c) => c.slug === 'users')?.auth

  it('should use the users collection to sign in to the admin', () => {
    expect(config.admin.user).toBe('users')
    expect(usersAuth()).toBeTruthy()
  })

  it('should not auto-login or prefill the Sign In form', () => {
    expect(config.admin.autoLogin).toBeFalsy()
  })

  it('should sign in with email, not a username', () => {
    expect(usersAuth()).toMatchObject({ loginWithUsername: false })
  })
})
