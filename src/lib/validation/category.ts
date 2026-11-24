import { z } from 'zod'

import { check } from '@/lib/validation/check'

export const CATEGORY_NAME_MAX = 60

// Messages are plain English; the spec leaves the final copy open (CMS-F11 V1, V2).
export const CATEGORY_NAME_REQUIRED = 'Name is required.'
export const CATEGORY_NAME_TOO_LONG = `Name can have at most ${CATEGORY_NAME_MAX} characters.`
export const CATEGORY_SLUG_IN_USE = 'This slug is already used by another category.'

const nameSchema = z
  .string(CATEGORY_NAME_REQUIRED)
  .trim()
  .min(1, CATEGORY_NAME_REQUIRED)
  .max(CATEGORY_NAME_MAX, CATEGORY_NAME_TOO_LONG)

/** Returns true when the name is filled and short enough, otherwise the message to show. */
export const validateCategoryName = (value: unknown) => check(nameSchema, value)
