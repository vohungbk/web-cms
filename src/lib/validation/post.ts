import { hasText } from '@payloadcms/richtext-lexical/shared'
import { z } from 'zod'

import { check } from '@/lib/validation/check'

export const POST_EXCERPT_MAX = 300
export const POST_AUTHOR_MAX = 80

// Messages are plain English; the spec leaves the final copy open (CMS-F04 V1 to V4).
export const POST_SLUG_IN_USE = 'This slug is already used by another post.'
export const POST_EXCERPT_REQUIRED = 'Excerpt is required.'
export const POST_EXCERPT_TOO_LONG = `Excerpt can have at most ${POST_EXCERPT_MAX} characters.`
export const POST_CONTENT_REQUIRED = 'Content is required to publish.'
export const POST_AUTHOR_TOO_LONG = `Author can have at most ${POST_AUTHOR_MAX} characters.`

const excerptSchema = z
  .string(POST_EXCERPT_REQUIRED)
  .trim()
  .min(1, POST_EXCERPT_REQUIRED)
  .max(POST_EXCERPT_MAX, POST_EXCERPT_TOO_LONG)

// Author is optional free text (CMS-F04 F6, Q5), so an empty or missing value is valid.
const authorSchema = z.string().max(POST_AUTHOR_MAX, POST_AUTHOR_TOO_LONG).nullish()

/** Returns true when the excerpt is filled and short enough, otherwise the message to show. */
export const validatePostExcerpt = (value: unknown) => check(excerptSchema, value)

/**
 * Content is only required to publish (CMS-F04 V4); a draft may stay empty. Returns true when
 * valid, otherwise the message to show. An empty editor or a single empty paragraph counts as empty.
 */
export const validatePostContent = (value: unknown, status: unknown) =>
  status !== 'published' || hasText(value as Parameters<typeof hasText>[0])
    ? true
    : POST_CONTENT_REQUIRED

/** Returns true when the author is empty or short enough, otherwise the message to show. */
export const validatePostAuthor = (value: unknown) => check(authorSchema, value)
