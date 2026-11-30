import { hasText } from '@payloadcms/richtext-lexical/shared'
import { z } from 'zod'

import { check } from '@/lib/validation/check'

export const PROJECT_SUMMARY_MAX = 300
export const PROJECT_TECHNOLOGY_MAX = 40

// Messages are plain English; the specs leave the final copy open.
export const PROJECT_SLUG_IN_USE = 'This slug is already used by another project.'
export const PROJECT_SUMMARY_REQUIRED = 'Summary is required.'
export const PROJECT_SUMMARY_TOO_LONG = `Summary can have at most ${PROJECT_SUMMARY_MAX} characters.`
export const PROJECT_TEXT_REQUIRED = 'This text is required to publish.'
export const PROJECT_TECHNOLOGY_REQUIRED = 'Enter a technology name.'
export const PROJECT_TECHNOLOGY_TOO_LONG = `A technology name can have at most ${PROJECT_TECHNOLOGY_MAX} characters.`
export const PROJECT_LINK_INVALID = 'Enter a valid web link (http or https).'

const summarySchema = z
  .string(PROJECT_SUMMARY_REQUIRED)
  .trim()
  .min(1, PROJECT_SUMMARY_REQUIRED)
  .max(PROJECT_SUMMARY_MAX, PROJECT_SUMMARY_TOO_LONG)

const technologySchema = z
  .string(PROJECT_TECHNOLOGY_REQUIRED)
  .trim()
  .min(1, PROJECT_TECHNOLOGY_REQUIRED)
  .max(PROJECT_TECHNOLOGY_MAX, PROJECT_TECHNOLOGY_TOO_LONG)

// A link is optional. Only web links are allowed, so "javascript:..." never reaches a visitor.
const linkSchema = z
  .string()
  .trim()
  .refine((value) => {
    if (value === '') return true
    if (!URL.canParse(value)) return false
    const { protocol, hostname } = new URL(value)
    return (protocol === 'http:' || protocol === 'https:') && hostname.includes('.')
  }, PROJECT_LINK_INVALID)
  .nullish()

/** Returns true when the summary is filled and short enough, otherwise the message to show. */
export const validateProjectSummary = (value: unknown) => check(summarySchema, value)

/** Returns true when the technology name is filled and short enough, otherwise the message. */
export const validateProjectTechnology = (value: unknown) => check(technologySchema, value)

/** Returns true when the link is empty or a web link, otherwise the message to show. */
export const validateProjectLink = (value: unknown) => check(linkSchema, value)

/** The challenge and the solution are only required to publish; a draft may stay empty. */
export const validateProjectText = (value: unknown, status: unknown) =>
  status !== 'published' || hasText(value as Parameters<typeof hasText>[0])
    ? true
    : PROJECT_TEXT_REQUIRED
