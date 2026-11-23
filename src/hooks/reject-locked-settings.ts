import type { GlobalBeforeOperationHook } from 'payload'
import { Locked } from 'payload'

// Payload's REST update for a global does not check the lock (it does for collections), so a
// second administrator could still save while the first one is editing. This rejects that save
// before Payload clears the lock, with the same 423 a locked page gives (CMS-F07 E3). Local API calls have no user and pass.
export const rejectWhenLockedByAnother =
  (lockSeconds: number): GlobalBeforeOperationHook =>
  async ({ args, global, operation, req }) => {
    if (operation !== 'update' || !req.user) return args

    const { docs } = await req.payload.find({
      collection: 'payload-locked-documents',
      where: { globalSlug: { equals: global.slug } },
      sort: '-updatedAt',
      limit: 1,
      depth: 0,
      pagination: false,
      overrideAccess: true,
      req,
    })
    const lock = docs[0]
    if (!lock) return args

    const heldByAnother = lock.user.value !== req.user.id
    const idleMs = Date.now() - new Date(lock.updatedAt).getTime()
    if (heldByAnother && idleMs <= lockSeconds * 1000) {
      throw new Locked(`Site Settings are being edited by another administrator.`)
    }
    return args
  }
