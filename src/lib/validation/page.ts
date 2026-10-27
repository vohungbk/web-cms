import { z } from 'zod'

// Messages are plain English; the spec leaves the final copy open (CMS-F02 V1, V2).
export const TITLE_REQUIRED = 'Title is required.'
export const SLUG_REQUIRED = 'Slug is required.'
export const SLUG_INVALID =
  'Slug can only have lowercase letters, numbers and single hyphens, for example my-page.'
export const SLUG_IN_USE = 'This slug is already used by another page.'

const titleSchema = z.string(TITLE_REQUIRED).trim().min(1, TITLE_REQUIRED)

// Lowercase words joined by single hyphens, so a slug is safe in a URL path.
const slugSchema = z
  .string(SLUG_REQUIRED)
  .min(1, SLUG_REQUIRED)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, SLUG_INVALID)

const check = (schema: z.ZodType, value: unknown): true | string => {
  const result = schema.safeParse(value)
  return result.success ? true : result.error.issues[0].message
}

/** Returns true when the title is valid, otherwise the message to show. */
export const validateTitle = (value: unknown) => check(titleSchema, value)

/** Format check only. Uniqueness needs the database and lives in the collection. */
export const validateSlugFormat = (value: unknown) => check(slugSchema, value)
