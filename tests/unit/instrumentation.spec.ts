import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getEnv, assertDatabaseReachable } = vi.hoisted(() => ({
  getEnv: vi.fn(),
  assertDatabaseReachable: vi.fn(),
}))

vi.mock('@/lib/env', () => ({ getEnv }))
vi.mock('@/lib/database', () => ({ assertDatabaseReachable }))

import { onRequestError, register } from '@/instrumentation'

const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

beforeEach(() => {
  vi.stubEnv('NEXT_RUNTIME', 'nodejs')
  getEnv.mockReset().mockReturnValue({ APP_ENV: 'production', DATABASE_URL: 'postgresql://x' })
  assertDatabaseReachable.mockReset().mockResolvedValue(undefined)
  consoleError.mockClear()
})

afterEach(() => vi.unstubAllEnvs())

describe('error log (PUB-F11-S05-AC01, AC02, AC04)', () => {
  it('should write an unhandled error to the server log', () => {
    const error = new Error('x')

    onRequestError(
      error,
      { path: '/blog?x=1', method: 'GET', headers: {} },
      {
        routerKind: 'App Router',
        routePath: '/blog',
        routeType: 'render',
        renderSource: 'server-rendering',
        revalidateReason: undefined,
      },
    )

    expect(consoleError).toHaveBeenCalledTimes(1)
    const line = String(consoleError.mock.calls[0][0])
    expect(line).toContain('[server-error] error=Error')
  })
})

describe('database check at startup (PUB-F11-S05-AC03)', () => {
  it('should stop a local run when the database is unavailable', async () => {
    getEnv.mockReturnValue({ APP_ENV: 'local', DATABASE_URL: 'postgresql://x' })
    assertDatabaseReachable.mockRejectedValue(new Error('Cannot connect to the database'))

    await expect(register()).rejects.toThrow('Cannot connect to the database')
  })

  it.each(['staging', 'production'])(
    'should log the problem and keep running in %s when the database is unavailable',
    async (appEnv) => {
      getEnv.mockReturnValue({ APP_ENV: appEnv, DATABASE_URL: 'postgresql://x' })
      assertDatabaseReachable.mockRejectedValue(
        new Error('Cannot connect to the database at db.internal:5432/app (ECONNREFUSED).'),
      )

      await expect(register()).resolves.toBeUndefined()

      expect(consoleError).toHaveBeenCalledWith(expect.stringContaining('ECONNREFUSED'))
    },
  )

  it('should do nothing more when the database answers', async () => {
    await register()

    expect(consoleError).not.toHaveBeenCalled()
  })
})
