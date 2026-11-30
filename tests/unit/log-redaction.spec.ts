import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { installSafeConsole, redactLogText, serializeLogError } from '@/lib/log-redaction'

const EMAIL = 'visitor@example.test'
const MESSAGE = 'first line\nsecond line of a private message'

// The shape Drizzle gives a failed query: the SQL, then the values of its parameters.
function queryError(params: string, cause?: Error) {
  const error = new Error(
    `Failed query: insert into "contact_submissions" ("email", "message") values ($1, $2)\nparams: ${params}`,
    { cause },
  )
  error.stack = `Error: ${error.message}\n    at insert (/app/.next/server/chunks/a.js:1:2)\n    at run (/app/.next/server/chunks/b.js:3:4)`
  return error
}

describe('redactLogText (CMS-F13-S11-AC02)', () => {
  it('should remove the parameter values of a failed query and keep the SQL', () => {
    const text = queryError(`${EMAIL},${MESSAGE}`).stack ?? ''

    const cleaned = redactLogText(text)

    expect(cleaned).not.toContain(EMAIL)
    expect(cleaned).not.toContain('private message')
    expect(cleaned).toContain('insert into "contact_submissions"')
    expect(cleaned).toContain('params: [removed]')
  })

  it('should keep the stack frames that show where the error came from (AC03)', () => {
    const cleaned = redactLogText(queryError(EMAIL).stack ?? '')

    expect(cleaned).toContain('at insert (/app/.next/server/chunks/a.js:1:2)')
    expect(cleaned).toContain('at run (/app/.next/server/chunks/b.js:3:4)')
  })

  it('should remove the value that PostgreSQL adds to a constraint error', () => {
    const detail = `duplicate key value violates unique constraint "users_email_idx". Key (email)=(${EMAIL}) already exists.`

    expect(redactLogText(detail)).not.toContain(EMAIL)
    expect(redactLogText(detail)).toContain('unique constraint "users_email_idx"')
  })

  it('should leave a plain message unchanged', () => {
    const line = '[server-error] error=TypeError method=GET path=/blog route=/blog type=render'

    expect(redactLogText(line)).toBe(line)
  })
})

describe('serializeLogError (CMS-F13-S11-AC02, AC03)', () => {
  it('should keep the name, the code and the cause, without the values', () => {
    const cause = Object.assign(new Error(`Key (email)=(${EMAIL}) already exists.`), {
      code: '23505',
    })

    const logged = serializeLogError(queryError(EMAIL, cause))

    expect(JSON.stringify(logged)).not.toContain(EMAIL)
    expect(logged).toMatchObject({ type: 'Error' })
    expect((logged as { stack: string }).stack).toContain('Caused by:')
  })

  it('should give the code of the error when it has one (AC03)', () => {
    const error = Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:5432'), {
      code: 'ECONNREFUSED',
    })

    expect(serializeLogError(error)).toMatchObject({ code: 'ECONNREFUSED' })
  })

  it('should not print a value that is not an error', () => {
    expect(serializeLogError(`token=${EMAIL}`)).toEqual({ type: 'UnknownError' })
  })
})

describe('installSafeConsole (CMS-F13-S11-AC02)', () => {
  it('should clean a text and an error before they are printed', () => {
    const printed: unknown[][] = []
    const target = { error: (...args: unknown[]) => void printed.push(args) }

    installSafeConsole(target)
    target.error(`Failed query: select 1\nparams: ${EMAIL}`, queryError(EMAIL))

    const output = JSON.stringify(printed)
    expect(output).not.toContain(EMAIL)
    expect(output).toContain('select 1')
  })

  it('should print a text without values as it is', () => {
    const printed: unknown[][] = []
    const target = { error: (...args: unknown[]) => void printed.push(args) }

    installSafeConsole(target)
    target.error('Cannot connect to the database at db.internal:5432/app (ECONNREFUSED).')

    expect(printed).toEqual([
      ['Cannot connect to the database at db.internal:5432/app (ECONNREFUSED).'],
    ])
  })

  it('should wrap console.error only once, however often it is installed', () => {
    const printed: unknown[][] = []
    const target = { error: (...args: unknown[]) => void printed.push(args) }

    installSafeConsole(target)
    const first = target.error
    installSafeConsole(target)
    target.error('once')

    expect(target.error).toBe(first)
    expect(printed).toEqual([['once']])
  })
})

describe('Payload logger (CMS-F13-S11-AC02)', () => {
  beforeAll(() => {
    // Fake values: building the config does not connect to the database.
    vi.stubEnv('APP_ENV', 'local')
    vi.stubEnv('DATABASE_URL', 'postgresql://user:fake@127.0.0.1:5432/web_cms_test')
    vi.stubEnv('PAYLOAD_SECRET', 'x'.repeat(32))
  })

  afterAll(() => {
    vi.unstubAllEnvs()
  })

  it('should clean errors with the same function as the console', async () => {
    const config = await (await import('@/payload.config')).default

    expect(config.logger).toMatchObject({
      options: { serializers: { err: serializeLogError } },
    })
  })
})
