import type { Payload } from 'payload'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { disabledEmailAdapter, emailFor } from '@/lib/email'
import { parseEnv } from '@/lib/env'

const valid = {
  APP_ENV: 'local',
  DATABASE_URL: 'postgresql://user:fake@localhost:5432/cms',
  PAYLOAD_SECRET: 'a-very-secret-value-that-is-long-enough-123',
}

describe('SERVER_URL (CMS-F01-S12-AC01)', () => {
  it('should be optional', () => {
    expect(parseEnv(valid).SERVER_URL).toBeUndefined()
    expect(() => parseEnv({ ...valid, SERVER_URL: '' })).not.toThrow()
  })

  it.each(['https://cms.example.com', 'http://localhost:3000'])('should accept %s', (value) => {
    expect(parseEnv({ ...valid, SERVER_URL: value }).SERVER_URL).toBe(value)
  })

  it.each([
    'cms.example.com',
    'ftp://cms.example.com',
    'https://cms.example.com/admin',
    'https://cms.example.com/',
  ])('should reject %s and name the variable', (value) => {
    expect(() => parseEnv({ ...valid, SERVER_URL: value })).toThrow(/SERVER_URL must be/)
  })

  it('should require https in production', () => {
    const production = { ...valid, APP_ENV: 'production', BLOB_READ_WRITE_TOKEN: 'fake-blob-token' }
    expect(() => parseEnv({ ...production, SERVER_URL: 'http://cms.example.com' })).toThrow(
      /SERVER_URL must start with https:\/\/ in production/,
    )
    expect(parseEnv({ ...production, SERVER_URL: 'https://cms.example.com' }).SERVER_URL).toBe(
      'https://cms.example.com',
    )
  })
})

describe('email adapter by environment (CMS-F01-S12-AC01)', () => {
  it('should keep the default console adapter in local', () => {
    expect(emailFor('local')).toBeUndefined()
  })

  it.each(['staging', 'production'] as const)(
    'should use the disabled adapter in %s',
    (environment) => {
      expect(emailFor(environment)).toBe(disabledEmailAdapter)
    },
  )

  it('should not write the message, the address or the reset link to the log', async () => {
    const warn = vi.fn()
    const adapter = disabledEmailAdapter({ payload: { logger: { warn } } as unknown as Payload })

    await adapter.sendEmail({
      to: 'admin@example.test',
      subject: 'Reset your password',
      html: '<a href="https://cms.example.test/admin/reset/SECRET-TOKEN">reset</a>',
    })

    expect(warn).toHaveBeenCalledTimes(1)
    const logged = JSON.stringify(warn.mock.calls)
    expect(logged).not.toContain('SECRET-TOKEN')
    expect(logged).not.toContain('admin@example.test')
  })
})

describe('Payload config for emails (CMS-F01-S12-AC01)', () => {
  beforeEach(() => {
    // Fake values: building the config does not connect to the database.
    vi.stubEnv('DATABASE_URL', 'postgresql://user:fake@127.0.0.1:5432/web_cms_test')
    vi.stubEnv('PAYLOAD_SECRET', 'x'.repeat(32))
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('should build reset links from SERVER_URL', async () => {
    vi.stubEnv('APP_ENV', 'local')
    vi.stubEnv('SERVER_URL', 'https://cms.example.test')

    const config = await (await import('@/payload.config')).default
    expect(config.serverURL).toBe('https://cms.example.test')
  })

  it('should leave the server address empty when SERVER_URL is not set', async () => {
    vi.stubEnv('APP_ENV', 'local')
    vi.stubEnv('SERVER_URL', '')

    const config = await (await import('@/payload.config')).default
    expect(config.serverURL).toBe('')
  })
})
