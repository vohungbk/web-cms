import { ValidationError, type CollectionBeforeOperationHook } from 'payload'

import { validateFileSize } from '@/lib/validation/media-file-size'

// Runs before Payload stores the file or creates the record, so a rejected file leaves nothing
// behind (CMS-F06-S04 AC04). It measures the bytes received, not a size sent by the client (R9).
export const rejectOversizedFile: CollectionBeforeOperationHook = ({ args, operation }) => {
  if (operation !== 'create' && operation !== 'update') return args
  const file = args.req?.file
  if (!file) return args

  const result = validateFileSize(file.data?.length ?? file.size ?? 0)
  if (result !== true) {
    throw new ValidationError({ errors: [{ message: result, path: 'file' }] })
  }
  return args
}
