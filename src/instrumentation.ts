export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return

  const { assertDatabaseReachable } = await import('./lib/database')
  await assertDatabaseReachable(process.env.DATABASE_URL)
}
