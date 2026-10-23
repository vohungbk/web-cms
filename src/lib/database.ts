import { Pool } from 'pg'

export class DatabaseConnectionError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DatabaseConnectionError'
  }
}

/**
 * Describe where a connection string points, without credentials.
 * Returns host:port/database. Never echoes the input when it cannot be parsed.
 */
export function describeDatabaseTarget(connectionString: string): string {
  try {
    const url = new URL(connectionString)
    const port = url.port || '5432'
    const database = url.pathname.replace(/^\//, '') || '(default)'
    return `${url.hostname}:${port}/${database}`
  } catch {
    return '(unreadable connection string)'
  }
}

/**
 * Check that PostgreSQL accepts a connection. On failure, throw an error that
 * names the target and an error code, and never includes the user, password,
 * or the raw connection string.
 */
export async function assertDatabaseReachable(
  connectionString: string | undefined,
  timeoutMs = 5000,
): Promise<void> {
  if (!connectionString) {
    throw new DatabaseConnectionError('DATABASE_URL is not set. Add it to your environment.')
  }

  const target = describeDatabaseTarget(connectionString)
  const pool = new Pool({
    connectionString,
    connectionTimeoutMillis: timeoutMs,
    max: 1,
  })
  // Without a listener, an idle-client error would crash the process with raw details.
  pool.on('error', () => {})

  try {
    await pool.query('select 1')
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : error instanceof Error
          ? error.name
          : 'UNKNOWN'
    throw new DatabaseConnectionError(
      `Cannot connect to the database at ${target} (${code}). ` +
        'Check that PostgreSQL is running and that DATABASE_URL is correct.',
    )
  } finally {
    await pool.end().catch(() => {})
  }
}
