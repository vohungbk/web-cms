import { describe, expect, it } from 'vitest'

import { EnvValidationError, parseEnv } from '@/lib/env'

const SECRET = 'a-very-secret-value-that-is-long-enough-123'

const BLOB_TOKEN = 'fake-blob-token'

const valid = {
  APP_ENV: 'local',
  DATABASE_URL: 'postgresql://user:pw@localhost:5432/cms',
  PAYLOAD_SECRET: SECRET,
}

describe('parseEnv', () => {
  it('should return typed values when all variables are valid', () => {
    const env = parseEnv(valid)
    expect(env.APP_ENV).toBe('local')
    expect(env.DATABASE_URL).toBe(valid.DATABASE_URL)
  })

  it('should accept the three environment names', () => {
    for (const name of ['local', 'staging', 'production']) {
      const env = parseEnv({ ...valid, APP_ENV: name, BLOB_READ_WRITE_TOKEN: BLOB_TOKEN })
      expect(env.APP_ENV).toBe(name)
    }
  })

  it('should name the variable when a required variable is missing', () => {
    const { DATABASE_URL: _omit, ...rest } = valid
    expect(() => parseEnv(rest)).toThrow(/DATABASE_URL is required/)
  })

  it('should treat an empty value as missing', () => {
    expect(() => parseEnv({ ...valid, PAYLOAD_SECRET: '' })).toThrow(/PAYLOAD_SECRET is required/)
  })

  it('should list every invalid variable in one message', () => {
    const error = (() => {
      try {
        parseEnv({})
      } catch (e) {
        return e as EnvValidationError
      }
    })()
    expect(error).toBeInstanceOf(EnvValidationError)
    expect(error?.variables).toEqual(['APP_ENV', 'DATABASE_URL', 'PAYLOAD_SECRET'])
  })

  it('should reject a secret that is too short without showing it', () => {
    const short = 'short-secret-value'
    const run = () => parseEnv({ ...valid, PAYLOAD_SECRET: short })
    expect(run).toThrow(/PAYLOAD_SECRET must be at least 32 characters/)
    expect(run).not.toThrow(new RegExp(short))
  })

  it('should reject a database URL that is not PostgreSQL without showing it', () => {
    const bad = 'mysql://root:hunter2@host/db'
    const run = () => parseEnv({ ...valid, DATABASE_URL: bad })
    expect(run).toThrow(/DATABASE_URL must be a PostgreSQL connection string/)
    expect(run).not.toThrow(/hunter2/)
  })

  it('should reject an unknown APP_ENV without showing the value', () => {
    const run = () => parseEnv({ ...valid, APP_ENV: 'prod-secret-name' })
    expect(run).toThrow(/APP_ENV must be one of/)
    expect(run).not.toThrow(/prod-secret-name/)
  })

  describe('BLOB_READ_WRITE_TOKEN (CMS-F06-S02-AC05)', () => {
    it('should allow a missing token in local development', () => {
      expect(parseEnv(valid).BLOB_READ_WRITE_TOKEN).toBeUndefined()
    })

    it.each(['staging', 'production'])(
      'should require the token in %s and name the variable',
      (name) => {
        expect(() => parseEnv({ ...valid, APP_ENV: name })).toThrow(
          /BLOB_READ_WRITE_TOKEN is required/,
        )
      },
    )

    it('should not show the token when another variable is invalid', () => {
      const run = () =>
        parseEnv({ ...valid, PAYLOAD_SECRET: 'short', BLOB_READ_WRITE_TOKEN: BLOB_TOKEN })
      expect(run).toThrow(/PAYLOAD_SECRET/)
      expect(run).not.toThrow(new RegExp(BLOB_TOKEN))
    })
  })
})
