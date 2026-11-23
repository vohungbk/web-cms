// Alt text rule for the Media library (CMS-F06-S05, spec F2, V3, Q2).
// Alt text is required and has at most 150 characters.

export const MAX_ALT_TEXT_LENGTH = 150

// Plain English; the spec leaves the final copy open (V3).
export const ALT_TEXT_REQUIRED = 'Alt text is required.'
export const ALT_TEXT_TOO_LONG = `Alt text must be ${MAX_ALT_TEXT_LENGTH} characters or fewer.`

/** Returns true when the alt text is valid, otherwise the message to show. */
export const validateAltText = (value: unknown): true | string => {
  const text = typeof value === 'string' ? value.trim() : ''
  if (text.length === 0) return ALT_TEXT_REQUIRED
  if (text.length > MAX_ALT_TEXT_LENGTH) return ALT_TEXT_TOO_LONG
  return true
}
