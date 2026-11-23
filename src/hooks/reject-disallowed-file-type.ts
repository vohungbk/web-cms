import { ValidationError, type CollectionBeforeOperationHook } from 'payload'

import { validateFileContent } from '@/lib/validation/media-file-type'

// Runs before Payload stores the file or creates the record, so a rejected file leaves nothing
// behind (CMS-F06-S03 AC06). It checks the content, not the name, so a renamed file is caught
// (AC02, spec E6).
export const rejectDisallowedFileType: CollectionBeforeOperationHook = ({ args, operation }) => {
  if (operation !== 'create' && operation !== 'update') return args
  const file = args.req?.file
  if (!file) return args

  const result = validateFileContent(file.data ?? new Uint8Array())
  if (result !== true) {
    throw new ValidationError({ errors: [{ message: result, path: 'file' }] })
  }
  return args
}
