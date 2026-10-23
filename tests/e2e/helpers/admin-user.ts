import { randomBytes } from 'node:crypto'
import { getPayload } from 'payload'

import config from '../../../src/payload.config'

/**
 * Payload sends visitors to "create first user" while the users table is empty,
 * so the Sign In screen only exists once a user exists. This creates a throwaway
 * user (fake email, random password) only when the table is empty, and removes it
 * afterwards. Existing users are never touched.
 */
export async function ensureSignInScreen(): Promise<() => Promise<void>> {
  const payload = await getPayload({ config })
  const { totalDocs } = await payload.count({ collection: 'users' })

  if (totalDocs > 0) {
    await payload.destroy()
    return async () => {}
  }

  const user = await payload
    .create({
      collection: 'users',
      data: { email: 'e2e-admin@example.test', password: randomBytes(24).toString('hex') },
    })
    .catch(async (error: unknown) => {
      await payload.destroy()
      throw error
    })

  return async () => {
    await payload.delete({ collection: 'users', id: user.id })
    await payload.destroy()
  }
}
