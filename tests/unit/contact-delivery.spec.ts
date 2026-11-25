import type { Payload } from 'payload'
import { describe, expect, it, vi } from 'vitest'

import { createContactDelivery } from '@/lib/contact-delivery'

const submission = {
  name: 'Alex Morgan',
  email: 'user@example.com',
  message: 'Hello, I have a question.',
}

function fakePayload() {
  const logger = { error: vi.fn() }
  const payload = {
    logger,
    create: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  }
  return { payload: payload as unknown as Payload, ...payload }
}

describe('storing a submission (CMS-F09-S07, S03-AC03)', () => {
  it('should save the record and then remove the expired ones', async () => {
    const { payload, create, delete: remove } = fakePayload()

    await createContactDelivery(payload, {}).store(submission)

    expect(create).toHaveBeenCalledWith({ collection: 'contactSubmissions', data: submission })
    expect(remove).toHaveBeenCalledTimes(1)
  })

  it('should still succeed and log a fixed text when the clean-up fails', async () => {
    const { payload, logger, delete: remove } = fakePayload()
    remove.mockRejectedValue(new Error('password=hunter2 refused'))

    await expect(createContactDelivery(payload, {}).store(submission)).resolves.toBeUndefined()

    const logged = JSON.stringify(logger.error.mock.calls)
    expect(logger.error).toHaveBeenCalledTimes(1)
    for (const secret of ['hunter2', submission.email, submission.message]) {
      expect(logged).not.toContain(secret)
    }
  })

  it('should fail when the record cannot be saved, and not clean up', async () => {
    const { payload, create, delete: remove } = fakePayload()
    create.mockRejectedValue(new Error('database down'))

    await expect(createContactDelivery(payload, {}).store(submission)).rejects.toThrow()
    expect(remove).not.toHaveBeenCalled()
  })
})
