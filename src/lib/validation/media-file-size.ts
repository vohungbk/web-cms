// File size rule for the Media library (CMS-F06-S04, spec V2, E2, R9).
// Shared by the server hook and the admin upload field, so the limit lives in one place.

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024

// Plain English; the spec leaves the final copy open (V2).
export const FILE_TOO_LARGE = 'This file is too large.'

/** A file of exactly the limit is accepted. */
export const isWithinSizeLimit = (sizeInBytes: number) => sizeInBytes <= MAX_FILE_SIZE_BYTES

/** Returns true when the size is within the limit, otherwise the message to show. */
export const validateFileSize = (sizeInBytes: number): true | string =>
  isWithinSizeLimit(sizeInBytes) ? true : FILE_TOO_LARGE
