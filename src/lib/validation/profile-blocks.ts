import { z } from 'zod'

import { check } from '@/lib/validation/check'

export const SKILL_GROUP_NAME_MAX = 60
export const SKILL_NAME_MAX = 40
export const EXPERIENCE_ROLE_MAX = 100
export const EXPERIENCE_ORGANIZATION_MAX = 100
export const EXPERIENCE_DESCRIPTION_MAX = 1000

// Messages are plain English; the specs leave the final copy open (PRT-F02 Q1).
export const SKILLS_REQUIRED = 'Add at least one group with at least one skill.'
export const EXPERIENCE_REQUIRED = 'Add at least one experience entry.'
export const SKILL_GROUP_NAME_REQUIRED = 'Group name is required.'
export const SKILL_NAME_REQUIRED = 'Skill name is required.'
export const EXPERIENCE_ROLE_REQUIRED = 'Role is required.'
export const EXPERIENCE_ORGANIZATION_REQUIRED = 'Organization is required.'
export const EXPERIENCE_DESCRIPTION_REQUIRED = 'Description is required.'
export const EXPERIENCE_START_REQUIRED = 'Start date is required.'
export const EXPERIENCE_END_REQUIRED = 'Set an end date or tick Present.'
export const EXPERIENCE_END_BEFORE_START = 'The end date cannot be before the start date.'

const required = (message: string, max: number, tooLong: string) =>
  z.string(message).trim().min(1, message).max(max, tooLong)

const groupNameSchema = required(
  SKILL_GROUP_NAME_REQUIRED,
  SKILL_GROUP_NAME_MAX,
  `Group name can have at most ${SKILL_GROUP_NAME_MAX} characters.`,
)
const skillNameSchema = required(
  SKILL_NAME_REQUIRED,
  SKILL_NAME_MAX,
  `A skill name can have at most ${SKILL_NAME_MAX} characters.`,
)
const roleSchema = required(
  EXPERIENCE_ROLE_REQUIRED,
  EXPERIENCE_ROLE_MAX,
  `Role can have at most ${EXPERIENCE_ROLE_MAX} characters.`,
)
const organizationSchema = required(
  EXPERIENCE_ORGANIZATION_REQUIRED,
  EXPERIENCE_ORGANIZATION_MAX,
  `Organization can have at most ${EXPERIENCE_ORGANIZATION_MAX} characters.`,
)
const descriptionSchema = required(
  EXPERIENCE_DESCRIPTION_REQUIRED,
  EXPERIENCE_DESCRIPTION_MAX,
  `Description can have at most ${EXPERIENCE_DESCRIPTION_MAX} characters.`,
)

export const validateSkillGroupName = (value: unknown) => check(groupNameSchema, value)
export const validateSkillName = (value: unknown) => check(skillNameSchema, value)
export const validateExperienceRole = (value: unknown) => check(roleSchema, value)
export const validateExperienceOrganization = (value: unknown) => check(organizationSchema, value)
export const validateExperienceDescription = (value: unknown) => check(descriptionSchema, value)

const time = (value: unknown) => (typeof value === 'string' ? new Date(value).getTime() : NaN)

/** The start date is required. */
export const validateExperienceStart = (value: unknown) =>
  Number.isNaN(time(value)) ? EXPERIENCE_START_REQUIRED : true

/**
 * An entry that is still going on ticks Present and needs no end date. Any other entry needs an
 * end date, and it cannot be before the start date (PRT-F02-S02-AC02).
 */
export function validateExperienceEnd(
  value: unknown,
  sibling: { startDate?: unknown; current?: unknown } | undefined,
) {
  if (sibling?.current === true) return true
  if (Number.isNaN(time(value))) return EXPERIENCE_END_REQUIRED
  const start = time(sibling?.startDate)
  return !Number.isNaN(start) && time(value) < start ? EXPERIENCE_END_BEFORE_START : true
}
