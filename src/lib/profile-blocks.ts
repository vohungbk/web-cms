import { formatMonthYear } from '@/lib/format-date'

type Filled = string | null | undefined
const blank = (value: Filled) => !value?.trim()

type Skill = { id?: string | null; name?: Filled }
type SkillGroup = { id?: string | null; name?: Filled; skills?: Skill[] | null }

/**
 * Groups that have a name and at least one skill with a name. A skill without a name is left out
 * and a group left with nothing is left out too, so the block never shows an empty group
 * (PRT-F02-S03-AC04).
 */
export function keepCompleteGroups(groups: readonly SkillGroup[] | null | undefined) {
  return (groups ?? []).flatMap((group) => {
    const skills = (group.skills ?? []).filter((skill) => !blank(skill.name))
    return blank(group.name) || skills.length === 0 ? [] : [{ ...group, skills }]
  })
}

type Entry = {
  id?: string | null
  role?: Filled
  organization?: Filled
  startDate?: Filled
  endDate?: Filled
  current?: boolean | null
  description?: Filled
}

/** Entries with a role, an organization and a start date, newest first (PRT-F02-S02-AC02). */
export function sortExperience<T extends Entry>(entries: readonly T[] | null | undefined) {
  return [...(entries ?? [])]
    .filter((entry) => !blank(entry.role) && !blank(entry.organization) && entry.startDate)
    .sort(
      (a, b) =>
        new Date(b.startDate as string).getTime() - new Date(a.startDate as string).getTime(),
    )
}

/** "Mar 2022 – Present" or "Mar 2022 – Jun 2023". An entry with no end date counts as present. */
export function experiencePeriod(entry: Pick<Entry, 'startDate' | 'endDate' | 'current'>) {
  const start = formatMonthYear(entry.startDate as string)
  const end = !entry.current && entry.endDate ? formatMonthYear(entry.endDate) : 'Present'
  return `${start} – ${end}`
}
