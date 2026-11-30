import type { Instrumentation } from 'next'

import { installSafeConsole } from './lib/log-redaction'
import { describeRequestError } from './lib/request-error'

export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return

  // Next.js prints unhandled errors itself, so clean what console.error prints (CMS-F13-S11).
  installSafeConsole()

  const { getEnv } = await import('./lib/env')
  const { assertDatabaseReachable } = await import('./lib/database')

  const env = getEnv()
  try {
    await assertDatabaseReachable(env.DATABASE_URL)
  } catch (error) {
    // Local: stop at once. Deployed: log and keep serving, so a visitor gets the error page of the
    // site (PUB-F11-S05-AC03). The message has the host and the error code, never the password.
    if (env.APP_ENV === 'local') throw error
    console.error(error instanceof Error ? error.message : 'Database check failed')
  }
}

// Unhandled errors go to the server log, which is the hosting log on Vercel (PUB-F11-S05).
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  console.error(describeRequestError(error, request, context))
}
