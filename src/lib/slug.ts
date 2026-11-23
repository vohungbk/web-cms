// Lowercase, and spaces become hyphens. Other symbols stay, so the format check rejects them
// (CMS-F08-S01 AC02, AC03). Used in the editor while typing and on the server before validation.
export const normalizeSlugInput = (value: string) => value.toLowerCase().replace(/\s+/g, '-')

// Server side: also drops spaces around the value, which would otherwise become hyphens.
export const normalizeSlug = (value: string) => normalizeSlugInput(value.trim())
