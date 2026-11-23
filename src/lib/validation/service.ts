import { z } from 'zod'

import { check } from '@/lib/validation/check'

export const SERVICE_SUMMARY_MAX = 300

// Messages are plain English; the spec leaves the final copy open (CMS-F05 V1 to V4).
export const SERVICE_TITLE_REQUIRED = 'Title is required.'
export const SERVICE_SUMMARY_REQUIRED = 'Summary is required.'
export const SERVICE_SUMMARY_TOO_LONG = `Summary can have at most ${SERVICE_SUMMARY_MAX} characters.`
export const SERVICE_SORT_ORDER_INVALID = 'Enter a whole number.'
export const SERVICE_SLUG_IN_USE = 'This slug is already used by another service.'

const titleSchema = z.string(SERVICE_TITLE_REQUIRED).trim().min(1, SERVICE_TITLE_REQUIRED)

const summarySchema = z
  .string(SERVICE_SUMMARY_REQUIRED)
  .trim()
  .min(1, SERVICE_SUMMARY_REQUIRED)
  .max(SERVICE_SUMMARY_MAX, SERVICE_SUMMARY_TOO_LONG)

const sortOrderSchema = z.number(SERVICE_SORT_ORDER_INVALID).int(SERVICE_SORT_ORDER_INVALID)

/** Returns true when the title is valid, otherwise the message to show. */
export const validateServiceTitle = (value: unknown) => check(titleSchema, value)

/** Returns true when the summary is filled and short enough, otherwise the message to show. */
export const validateServiceSummary = (value: unknown) => check(summarySchema, value)

/** Returns true when the sort order is a whole number, otherwise the message to show. */
export const validateServiceSortOrder = (value: unknown) => check(sortOrderSchema, value)
