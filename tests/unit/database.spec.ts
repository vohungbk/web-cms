import { describe, expect, it } from 'vitest'

import {
  DatabaseConnectionError,
  assertDatabaseReachable,
  describeDatabaseTarget,
} from '@/lib/database'

const SECRET_PASSWORD = 'p4ss-should-never-appear'
const unreachable = `postgresql://app_user:${SECRET_PASSWORD}@127.0.0.1:1/web_cms`

describe('describeDatabaseTarget', () => {
  it('should return host, port and database without credentials', () => {
    expect(describeDatabaseTarget(unreachable)).toBe('127.0.0.1:1/web_cms')
  })

  it('should use the default port when none is given', () => {
    expect(describeDatabaseTarget('postgresql://u:p@db.example.com/cms')).toBe(
      'db.example.com:5432/cms',
    )
  })

  it('should not echo an unreadable connection string', () => {
    const result = describeDatabaseTarget(`not a url ${SECRET_PASSWORD}`)
    expect(result).not.toContain(SECRET_PASSWORD)
  })
})

describe('assertDatabaseReachable', () => {
  it('should name DATABASE_URL when it is missing', async () => {
    await expect(assertDatabaseReachable(undefined)).rejects.toThrow(/DATABASE_URL is not set/)
  })

  it('should fail with a clear message when the database is unavailable', async () => {
    const error = await assertDatabaseReachable(unreachable, 1000).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(DatabaseConnectionError)
    expect((error as Error).message).toContain(
      'Cannot connect to the database at 127.0.0.1:1/web_cms',
    )
  })

  it('should show no password or user when the database is unavailable', async () => {
    const error = (await assertDatabaseReachable(unreachable, 1000).catch(
      (e: unknown) => e,
    )) as Error
    expect(error.message).not.toContain(SECRET_PASSWORD)
    expect(error.message).not.toContain('app_user')
    expect(error.message).not.toContain('postgresql://')
  })
})
