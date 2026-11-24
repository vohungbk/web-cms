import { z } from 'zod'

import { check } from '@/lib/validation/check'
import { SEO_DESCRIPTION_MAX, SEO_TITLE_MAX } from '@/lib/validation/site-settings'

// Messages are plain English; the spec leaves the final copy open (CMS-F02 V1, V2).
export const TITLE_REQUIRED = 'Title is required.'
export const SLUG_REQUIRED = 'Slug is required.'
export const SLUG_INVALID =
  'Slug can only have lowercase letters, numbers and single hyphens, for example my-page.'
export const SLUG_RESERVED = 'This slug is reserved by the site. Choose another one.'
export const SLUG_CHANGE_WARNING =
  'Changing the slug changes the page URL. The old URL will show a not-found page.'
export const SLUG_IN_USE = 'This slug is already used by another page.'

const titleSchema = z.string(TITLE_REQUIRED).trim().min(1, TITLE_REQUIRED)

// Lowercase words joined by single hyphens, so a slug is safe in a URL path.
const slugSchema = z
  .string(SLUG_REQUIRED)
  .min(1, SLUG_REQUIRED)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, SLUG_INVALID)

// Paths the site itself uses (CMS-F08 E3). Services is not here: its page is a CMS page with the
// slug services, shown at /services (PUB-F03).
export const RESERVED_SLUGS = [
  'admin',
  'api',
  'blog',
  'contact',
  'sitemap.xml',
  'robots.txt',
] as const

/** Returns true when the title is valid, otherwise the message to show. */
export const validateTitle = (value: unknown) => check(titleSchema, value)

/** Format check only. Services use it: their slug lives under /services, so no reserved words. */
export const validateSlugPattern = (value: unknown) => check(slugSchema, value)

/** Format and reserved-word check. Uniqueness needs the database and lives in the collection. */
export const validateSlugFormat = (value: unknown) => {
  // Checked first, so sitemap.xml gets the reserved message and not the format one.
  if (typeof value === 'string' && (RESERVED_SLUGS as readonly string[]).includes(value)) {
    return SLUG_RESERVED
  }
  return validateSlugPattern(value)
}

export const PAGE_SEO_TITLE_TOO_LONG = `SEO title can have at most ${SEO_TITLE_MAX} characters.`
export const PAGE_SEO_DESCRIPTION_TOO_LONG = `SEO description can have at most ${SEO_DESCRIPTION_MAX} characters.`
export const CANONICAL_URL_INVALID = 'Enter a valid URL.'

// SEO fields are optional, so an empty or missing value is valid (CMS-F08 F2, F3, F5).
const seoTitleSchema = z.string().trim().max(SEO_TITLE_MAX, PAGE_SEO_TITLE_TOO_LONG).nullish()
const seoDescriptionSchema = z
  .string()
  .trim()
  .max(SEO_DESCRIPTION_MAX, PAGE_SEO_DESCRIPTION_TOO_LONG)
  .nullish()

// An absolute web address, so "javascript:..." never reaches the public page (CMS-F08 V5).
const canonicalUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === '' ||
      (URL.canParse(value) && ['http:', 'https:'].includes(new URL(value).protocol)),
    CANONICAL_URL_INVALID,
  )
  .nullish()

/** Returns true when the SEO title is empty or short enough, otherwise the message to show. */
export const validateSeoTitle = (value: unknown) => check(seoTitleSchema, value)

/** Returns true when the SEO description is empty or short enough, otherwise the message. */
export const validateSeoDescription = (value: unknown) => check(seoDescriptionSchema, value)

/** Returns true when the canonical URL is empty or an absolute web address, otherwise the message. */
export const validateCanonicalUrl = (value: unknown) => check(canonicalUrlSchema, value)
