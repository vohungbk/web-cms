import { hasText } from '@payloadcms/richtext-lexical/shared'
import { z } from 'zod'

import { isSafeUrl } from '@/lib/safe-link-converter'
import { check } from '@/lib/validation/check'

export const HERO_HEADING_MAX = 100
export const HERO_SUBHEADING_MAX = 250
export const HERO_BUTTON_LABEL_MAX = 50
const BLOCK_LINK_MAX = 255

// Messages are plain English; the spec leaves the final copy open (CMS-F03 V1).
export const HERO_HEADING_REQUIRED = 'Heading is required.'
export const HERO_HEADING_TOO_LONG = `Heading can have at most ${HERO_HEADING_MAX} characters.`
export const HERO_SUBHEADING_TOO_LONG = `Subheading can have at most ${HERO_SUBHEADING_MAX} characters.`
const HERO_BUTTON_LABEL_TOO_LONG = `Button label can have at most ${HERO_BUTTON_LABEL_MAX} characters.`
export const HERO_BUTTON_LABEL_REQUIRED = 'Button label is required when a button link is set.'
export const HERO_BUTTON_LINK_REQUIRED = 'Button link is required when a button label is set.'
export const BLOCK_LINK_INVALID = 'Enter a valid link.'
export const RICH_TEXT_REQUIRED = 'Content is required.'
export const IMAGE_REQUIRED = 'Image is required.'
export const IMAGE_TEXT_REQUIRED = 'Text is required.'
export const IMAGE_DELETED_WARNING =
  'The image of this block was deleted from Media. Choose another image.'

const headingMaxSchema = z.string().trim().max(HERO_HEADING_MAX, HERO_HEADING_TOO_LONG)
const headingSchema = z
  .string(HERO_HEADING_REQUIRED)
  .trim()
  .min(1, HERO_HEADING_REQUIRED)
  .pipe(headingMaxSchema)

const subheadingSchema = z
  .string()
  .trim()
  .max(HERO_SUBHEADING_MAX, HERO_SUBHEADING_TOO_LONG)
  .nullish()
const buttonLabelSchema = z
  .string()
  .trim()
  .max(HERO_BUTTON_LABEL_MAX, HERO_BUTTON_LABEL_TOO_LONG)
  .nullish()
const optionalHeadingSchema = headingMaxSchema.nullish()
const textSchema = z.string(IMAGE_TEXT_REQUIRED).trim().min(1, IMAGE_TEXT_REQUIRED)

// Only web, email, phone, a path on this site or an anchor, so "javascript:..." never reaches the
// public page (same rule as the footer links).
const buttonLinkSchema = z
  .string()
  .trim()
  .max(BLOCK_LINK_MAX, BLOCK_LINK_INVALID)
  .refine((value) => value === '' || isSafeUrl(value), BLOCK_LINK_INVALID)
  .nullish()

const isFilled = (value: unknown) => typeof value === 'string' && value.trim() !== ''

/** Returns true when the Hero heading is filled and short enough, otherwise the message. */
export const validateHeroHeading = (value: unknown) => check(headingSchema, value)

/** Returns true when the Hero subheading is empty or short enough, otherwise the message. */
export const validateHeroSubheading = (value: unknown) => check(subheadingSchema, value)

/** The button is optional, but its label and link come together. */
export const validateHeroButtonLabel = (value: unknown, siblingData: unknown) => {
  const result = check(buttonLabelSchema, value)
  if (result !== true) return result
  const link = (siblingData as { buttonLink?: unknown } | undefined)?.buttonLink
  return !isFilled(value) && isFilled(link) ? HERO_BUTTON_LABEL_REQUIRED : true
}

export const validateHeroButtonLink = (value: unknown, siblingData: unknown) => {
  const result = check(buttonLinkSchema, value)
  if (result !== true) return result
  const label = (siblingData as { buttonLabel?: unknown } | undefined)?.buttonLabel
  return isFilled(value) || !isFilled(label) ? true : HERO_BUTTON_LINK_REQUIRED
}

/** An empty editor or a single empty paragraph counts as empty. */
export const validateRichTextContent = (value: unknown) =>
  hasText(value as Parameters<typeof hasText>[0]) ? true : RICH_TEXT_REQUIRED

export const validateImageWithTextHeading = (value: unknown) => check(optionalHeadingSchema, value)

export const validateImageWithTextText = (value: unknown) => check(textSchema, value)

export const validateRequiredImage = (value: unknown) => (value ? true : IMAGE_REQUIRED)

// Services list, Featured posts, CTA and Testimonials (CMS-F03-S06 to S08).
export const CTA_TEXT_MAX = 250
export const TESTIMONIAL_QUOTE_MAX = 500
export const TESTIMONIAL_NAME_MAX = 100
export const TESTIMONIAL_ROLE_MAX = 100

export const CTA_BUTTON_LABEL_REQUIRED = 'Button label is required.'
export const CTA_BUTTON_LINK_REQUIRED = 'Button link is required.'
export const CTA_TEXT_TOO_LONG = `Text can have at most ${CTA_TEXT_MAX} characters.`
export const TESTIMONIAL_QUOTE_REQUIRED = 'Quote is required.'
export const TESTIMONIAL_QUOTE_TOO_LONG = `Quote can have at most ${TESTIMONIAL_QUOTE_MAX} characters.`
export const TESTIMONIAL_NAME_REQUIRED = 'Name is required.'
export const TESTIMONIAL_NAME_TOO_LONG = `Name can have at most ${TESTIMONIAL_NAME_MAX} characters.`
export const TESTIMONIAL_ROLE_TOO_LONG = `Role or company can have at most ${TESTIMONIAL_ROLE_MAX} characters.`
export const TESTIMONIALS_REQUIRED = 'Add at least one testimonial.'

const requiredText = (required: string, max: number, tooLong: string) =>
  z.string(required).trim().min(1, required).pipe(z.string().max(max, tooLong))

const ctaButtonLabelSchema = requiredText(
  CTA_BUTTON_LABEL_REQUIRED,
  HERO_BUTTON_LABEL_MAX,
  HERO_BUTTON_LABEL_TOO_LONG,
)
const ctaButtonLinkSchema = z
  .string(CTA_BUTTON_LINK_REQUIRED)
  .trim()
  .min(1, CTA_BUTTON_LINK_REQUIRED)
  .max(BLOCK_LINK_MAX, BLOCK_LINK_INVALID)
  .refine(isSafeUrl, BLOCK_LINK_INVALID)
const ctaTextSchema = z.string().trim().max(CTA_TEXT_MAX, CTA_TEXT_TOO_LONG).nullish()
const quoteSchema = requiredText(
  TESTIMONIAL_QUOTE_REQUIRED,
  TESTIMONIAL_QUOTE_MAX,
  TESTIMONIAL_QUOTE_TOO_LONG,
)
const nameSchema = requiredText(
  TESTIMONIAL_NAME_REQUIRED,
  TESTIMONIAL_NAME_MAX,
  TESTIMONIAL_NAME_TOO_LONG,
)
const roleSchema = z.string().trim().max(TESTIMONIAL_ROLE_MAX, TESTIMONIAL_ROLE_TOO_LONG).nullish()

/** The heading of the Services list and Featured posts blocks is optional. */
export const validateOptionalBlockHeading = (value: unknown) => check(optionalHeadingSchema, value)

export const validateCtaText = (value: unknown) => check(ctaTextSchema, value)
export const validateCtaButtonLabel = (value: unknown) => check(ctaButtonLabelSchema, value)
/** The CTA destination must be filled and a safe link (CMS-F03 V2). */
export const validateCtaButtonLink = (value: unknown) => check(ctaButtonLinkSchema, value)

export const validateTestimonialQuote = (value: unknown) => check(quoteSchema, value)
export const validateTestimonialName = (value: unknown) => check(nameSchema, value)
export const validateTestimonialRole = (value: unknown) => check(roleSchema, value)
