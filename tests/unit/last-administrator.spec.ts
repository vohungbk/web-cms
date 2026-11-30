import type { PayloadRequest } from 'payload'
import { describe, expect, it, vi } from 'vitest'

import {
  keepLastAdministratorOnDelete,
  keepLastAdministratorOnDemote,
  LAST_ADMINISTRATOR_MESSAGE,
} from '@/hooks/protect-last-administrator'

// A request whose database holds `others` administrators besides the user being changed.
function request({
  others,
  user = { id: 1 },
  role = 'administrator',
}: {
  others: number
  user?: unknown
  role?: string
}) {
  const count = vi.fn().mockResolvedValue({ totalDocs: others })
  const findByID = vi.fn().mockResolvedValue({ id: 1, role })
  return { req: { user, payload: { count, findByID } } as unknown as PayloadRequest, count }
}

const demote = (req: PayloadRequest, data: Record<string, unknown>, role = 'administrator') =>
  keepLastAdministratorOnDemote({
    data,
    operation: 'update',
    originalDoc: { id: 1, role },
    req,
  } as never)

describe('deleting the last administrator (CMS-F12-S04-AC01, AC03, AC04)', () => {
  it('should block the delete and explain why when no other administrator exists', async () => {
    const { req } = request({ others: 0 })
    await expect(keepLastAdministratorOnDelete({ id: 1, req } as never)).rejects.toThrow(
      LAST_ADMINISTRATOR_MESSAGE,
    )
  })

  it('should allow the delete when another administrator exists', async () => {
    const { req } = request({ others: 1 })
    await expect(keepLastAdministratorOnDelete({ id: 1, req } as never)).resolves.toBeUndefined()
  })

  it('should allow deleting an editor even when only one administrator exists', async () => {
    const { req } = request({ others: 0, role: 'editor' })
    await expect(keepLastAdministratorOnDelete({ id: 1, req } as never)).resolves.toBeUndefined()
  })

  it('should count the other administrators, not the one being deleted', async () => {
    const { req, count } = request({ others: 1 })
    await keepLastAdministratorOnDelete({ id: 1, req } as never)
    expect(count.mock.calls[0]?.[0].where).toEqual({
      role: { equals: 'administrator' },
      id: { not_equals: 1 },
    })
  })

  it('should skip the check for server code without a user', async () => {
    const { req, count } = request({ others: 0, user: null })
    await expect(keepLastAdministratorOnDelete({ id: 1, req } as never)).resolves.toBeUndefined()
    expect(count).not.toHaveBeenCalled()
  })

  it('should show the message to the person who made the request', async () => {
    const { req } = request({ others: 0 })
    const error = await keepLastAdministratorOnDelete({ id: 1, req } as never).catch(
      (error: unknown) => error,
    )
    expect(error).toMatchObject({ status: 400, isPublic: true })
  })
})

describe('demoting the last administrator (CMS-F12-S04-AC02, AC04)', () => {
  it('should block the change to editor when no other administrator exists', async () => {
    const { req } = request({ others: 0 })
    await expect(demote(req, { role: 'editor' })).rejects.toThrow(LAST_ADMINISTRATOR_MESSAGE)
  })

  it('should allow the change when another administrator exists', async () => {
    const { req } = request({ others: 2 })
    await expect(demote(req, { role: 'editor' })).resolves.toEqual({ role: 'editor' })
  })

  it('should allow a save that keeps the administrator role', async () => {
    const { req } = request({ others: 0 })
    await expect(demote(req, { role: 'administrator' })).resolves.toEqual({
      role: 'administrator',
    })
  })

  it('should allow a save that does not send a role', async () => {
    const { req } = request({ others: 0 })
    await expect(demote(req, { email: 'a@example.test' })).resolves.toEqual({
      email: 'a@example.test',
    })
  })

  it('should allow promoting an editor', async () => {
    const { req } = request({ others: 0 })
    await expect(demote(req, { role: 'administrator' }, 'editor')).resolves.toBeDefined()
  })

  it('should skip the check for server code without a user', async () => {
    const { req, count } = request({ others: 0, user: null })
    await expect(demote(req, { role: 'editor' })).resolves.toEqual({ role: 'editor' })
    expect(count).not.toHaveBeenCalled()
  })
})
