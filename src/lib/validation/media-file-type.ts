// File type rules for the Media library (CMS-F06-S03, spec V1, E1, E6, R9).
// Shared by the server hook and the admin upload field, so the list lives in one place.
// SVG is not allowed (Q1): it can carry scripts.

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
] as const

// Plain English; the spec leaves the final copy open (V1).
export const FILE_TYPE_NOT_ALLOWED = 'This file type is not allowed.'

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((value, index) => bytes[offset + index] === value)

const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0))

/** Browser check: the type the browser reports for a chosen file (it comes from the extension). */
export const isAllowedMimeType = (mimeType: string | undefined) =>
  ALLOWED_IMAGE_TYPES.some((type) => type === mimeType?.toLowerCase())

/**
 * Server check: the real type, read from the first bytes of the file. The file name and the
 * type sent by the client are never trusted. Returns null when the content is not an allowed image.
 */
export function detectImageType(bytes: Uint8Array): (typeof ALLOWED_IMAGE_TYPES)[number] | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png'
  if (startsWith(bytes, ascii('GIF87a')) || startsWith(bytes, ascii('GIF89a'))) return 'image/gif'
  if (startsWith(bytes, ascii('RIFF')) && startsWith(bytes, ascii('WEBP'), 8)) return 'image/webp'
  if (
    startsWith(bytes, ascii('ftyp'), 4) &&
    (startsWith(bytes, ascii('avif'), 8) || startsWith(bytes, ascii('avis'), 8))
  ) {
    return 'image/avif'
  }
  return null
}

/** Returns true when the content is an allowed image, otherwise the message to show. */
export const validateFileContent = (bytes: Uint8Array): true | string =>
  detectImageType(bytes) ? true : FILE_TYPE_NOT_ALLOWED
