import { z } from 'zod'

import { check } from '@/lib/validation/check'

export const SITE_NAME_MAX = 80
export const TAGLINE_MAX = 120

// Messages are plain English; the spec leaves the final copy open (CMS-F07 V1).
export const SITE_NAME_REQUIRED = 'Site name is required.'
export const SITE_NAME_TOO_LONG = `Site name can have at most ${SITE_NAME_MAX} characters.`
export const TAGLINE_TOO_LONG = `Tagline can have at most ${TAGLINE_MAX} characters.`

const siteNameSchema = z
  .string(SITE_NAME_REQUIRED)
  .trim()
  .min(1, SITE_NAME_REQUIRED)
  .max(SITE_NAME_MAX, SITE_NAME_TOO_LONG)

// The tagline is optional, so an empty or missing value is valid.
const taglineSchema = z.string().max(TAGLINE_MAX, TAGLINE_TOO_LONG).nullish()

/** Returns true when the site name is valid, otherwise the message to show. */
export const validateSiteName = (value: unknown) => check(siteNameSchema, value)

/** Returns true when the tagline is valid, otherwise the message to show. */
export const validateTagline = (value: unknown) => check(taglineSchema, value)
