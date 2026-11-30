import { randomBytes } from 'node:crypto'
import { getPayload } from 'payload'

import config from '../../../src/payload.config'

/**
 * Payload sends visitors to "create first user" while the users table is empty,
 * so the Sign In screen only exists once a user exists. This creates a throwaway
 * user (fake email, random password) only when the table is empty, and removes it
 * afterwards. Existing users are never touched. The Payload instance is shared by the
 * specs in one worker, so it is not destroyed here; the worker exits when the run ends.
 */
export async function ensureSignInScreen(): Promise<() => Promise<void>> {
  const payload = await getPayload({ config })
  const { totalDocs } = await payload.count({ collection: 'users' })

  if (totalDocs > 0) return async () => {}

  const user = await payload.create({
    collection: 'users',
    data: {
      email: 'e2e-admin@example.test',
      password: randomBytes(24).toString('hex'),
      role: 'administrator',
    },
  })

  return async () => {
    await payload.delete({ collection: 'users', id: user.id })
  }
}

export type TestAdmin = {
  id: number | string
  email: string
  password: string
  remove: () => Promise<void>
}

/**
 * Creates a throwaway user with a random password so a test can sign in, even when real users
 * already exist. Only this user is removed afterwards.
 */
export async function createTestUser(
  role: 'administrator' | 'editor',
  password = randomBytes(24).toString('hex'),
): Promise<TestAdmin> {
  const payload = await getPayload({ config })
  const email = `e2e-signin-${randomBytes(4).toString('hex')}@example.test`
  const user = await payload.create({ collection: 'users', data: { email, password, role } })

  return {
    id: user.id,
    email,
    password,
    remove: async () => {
      await payload.delete({ collection: 'users', id: user.id })
    },
  }
}

export const createTestAdmin = (password?: string) => createTestUser('administrator', password)
export const createTestEditor = (password?: string) => createTestUser('editor', password)
