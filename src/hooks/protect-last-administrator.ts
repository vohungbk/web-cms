import type {
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  PayloadRequest,
} from 'payload'
import { APIError } from 'payload'

export const LAST_ADMINISTRATOR_MESSAGE =
  'The last administrator cannot be deleted or demoted. Make another user an administrator first.'

// Number of administrators other than the one being changed. It reads through the request, so a
// bulk delete in one transaction sees the users already removed.
async function otherAdministrators(req: PayloadRequest, id: number | string) {
  const { totalDocs } = await req.payload.count({
    collection: 'users',
    where: { role: { equals: 'administrator' }, id: { not_equals: id } },
    req,
  })
  return totalDocs
}

const blocked = () => new APIError(LAST_ADMINISTRATOR_MESSAGE, 400, undefined, true)

// CMS-F12-S04. The rule protects people working in the CMS. Server code that calls the Local API
// without a user (scripts, tests) is trusted and passes, as in reject-locked-settings. A request
// over HTTP without a user never reaches this hook, because access refuses it first.
export const keepLastAdministratorOnDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  if (!req.user) return
  const user = await req.payload.findByID({
    collection: 'users',
    id,
    depth: 0,
    overrideAccess: true,
    req,
  })
  if (user.role === 'administrator' && (await otherAdministrators(req, id)) === 0) throw blocked()
}

export const keepLastAdministratorOnDemote: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  if (operation !== 'update' || !req.user || !originalDoc) return data
  const demoted = originalDoc.role === 'administrator' && data.role && data.role !== 'administrator'
  if (demoted && (await otherAdministrators(req, originalDoc.id)) === 0) throw blocked()
  return data
}
