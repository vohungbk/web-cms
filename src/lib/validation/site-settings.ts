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

export const CONTACT_PHONE_MAX = 30

export const CONTACT_EMAIL_INVALID = 'Enter a valid email.'
export const CONTACT_PHONE_TOO_LONG = `Phone can have at most ${CONTACT_PHONE_MAX} characters.`
export const CONTACT_PHONE_INVALID =
  'Phone can only have digits, spaces, plus, hyphen, dot and round brackets.'

// Contact details are optional. A blank value (even spaces only) counts as empty (CMS-F07-S03 E2).
const emailFormat = z.email()
const contactEmailSchema = z
  .string()
  .trim()
  .refine((value) => value === '' || emailFormat.safeParse(value).success, CONTACT_EMAIL_INVALID)
  .nullish()

// Phone is free text (Q1): digits, spaces, plus, hyphen, dot and round brackets, up to 30 characters.
const contactPhoneSchema = z
  .string()
  .trim()
  .max(CONTACT_PHONE_MAX, CONTACT_PHONE_TOO_LONG)
  .regex(/^[0-9 +\-.()]*$/, CONTACT_PHONE_INVALID)
  .nullish()

/** Returns true when the site name is valid, otherwise the message to show. */
export const validateSiteName = (value: unknown) => check(siteNameSchema, value)

/** Returns true when the tagline is valid, otherwise the message to show. */
export const validateTagline = (value: unknown) => check(taglineSchema, value)

/** Returns true when the contact email is empty or valid, otherwise the message to show. */
export const validateContactEmail = (value: unknown) => check(contactEmailSchema, value)

/** Returns true when the contact phone is empty or valid, otherwise the message to show. */
export const validateContactPhone = (value: unknown) => check(contactPhoneSchema, value)
