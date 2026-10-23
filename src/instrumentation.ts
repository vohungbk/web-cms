export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return

  const { getEnv } = await import('./lib/env')
  const { assertDatabaseReachable } = await import('./lib/database')

  const env = getEnv()
  await assertDatabaseReachable(env.DATABASE_URL)
}
