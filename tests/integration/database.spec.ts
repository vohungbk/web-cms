import { describe, expect, it } from 'vitest'

import { assertDatabaseReachable } from '@/lib/database'

const url = process.env.TEST_DATABASE_URL

// Needs a real PostgreSQL. CI provides TEST_DATABASE_URL; locally set it in .env.
describe.skipIf(!url)('database connection', () => {
  it('should connect using the connection string from the environment', async () => {
    await expect(assertDatabaseReachable(url)).resolves.toBeUndefined()
  })
})
