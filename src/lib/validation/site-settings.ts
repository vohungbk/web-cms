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

export const SEO_TITLE_MAX = 60
export const SEO_DESCRIPTION_MAX = 160

export const SOCIAL_LINK_INVALID = 'Enter a valid link.'
export const SEO_TITLE_TOO_LONG = `Default SEO title can have at most ${SEO_TITLE_MAX} characters.`
export const SEO_DESCRIPTION_TOO_LONG = `Default SEO description can have at most ${SEO_DESCRIPTION_MAX} characters.`

// Only web links are allowed, so "javascript:..." never reaches the public footer (CMS-F07-S04 V4).
const socialLinkSchema = z
  .string(SOCIAL_LINK_INVALID)
  .trim()
  .refine((value) => {
    if (!URL.canParse(value)) return false
    const { protocol, hostname } = new URL(value)
    return (protocol === 'http:' || protocol === 'https:') && hostname.includes('.')
  }, SOCIAL_LINK_INVALID)

// Default SEO values are optional, so an empty or missing value is valid (CMS-F07-S06).
const seoTitleSchema = z.string().max(SEO_TITLE_MAX, SEO_TITLE_TOO_LONG).nullish()
const seoDescriptionSchema = z.string().max(SEO_DESCRIPTION_MAX, SEO_DESCRIPTION_TOO_LONG).nullish()

/** Returns true when the social link URL is a valid web link, otherwise the message to show. */
export const validateSocialLinkUrl = (value: unknown) => check(socialLinkSchema, value)

/** Returns true when the default SEO title is empty or short enough, otherwise the message. */
export const validateDefaultSeoTitle = (value: unknown) => check(seoTitleSchema, value)

/** Returns true when the default SEO description is empty or short enough, otherwise the message. */
export const validateDefaultSeoDescription = (value: unknown) => check(seoDescriptionSchema, value)

export const CONTACT_CTA_HEADING_MAX = 100
export const CONTACT_CTA_TEXT_MAX = 250
export const CONTACT_CTA_LABEL_MAX = 50

export const CONTACT_CTA_HEADING_TOO_LONG = `Heading can have at most ${CONTACT_CTA_HEADING_MAX} characters.`
export const CONTACT_CTA_TEXT_TOO_LONG = `Text can have at most ${CONTACT_CTA_TEXT_MAX} characters.`
export const CONTACT_CTA_LABEL_TOO_LONG = `Button label can have at most ${CONTACT_CTA_LABEL_MAX} characters.`

// The contact call to action is optional (PRT-F05-S02), so an empty or missing value is valid.
const ctaHeadingSchema = z
  .string()
  .max(CONTACT_CTA_HEADING_MAX, CONTACT_CTA_HEADING_TOO_LONG)
  .nullish()
const ctaTextSchema = z.string().max(CONTACT_CTA_TEXT_MAX, CONTACT_CTA_TEXT_TOO_LONG).nullish()
const ctaLabelSchema = z.string().max(CONTACT_CTA_LABEL_MAX, CONTACT_CTA_LABEL_TOO_LONG).nullish()

/** Returns true when the heading is empty or short enough, otherwise the message to show. */
export const validateContactCtaHeading = (value: unknown) => check(ctaHeadingSchema, value)

/** Returns true when the text is empty or short enough, otherwise the message to show. */
export const validateContactCtaText = (value: unknown) => check(ctaTextSchema, value)

/** Returns true when the button label is empty or short enough, otherwise the message to show. */
export const validateContactCtaLabel = (value: unknown) => check(ctaLabelSchema, value)
