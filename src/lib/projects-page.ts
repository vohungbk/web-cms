import { z } from 'zod'

// Projects on one page of the list (PRT-F03 Q3).
export const PROJECTS_PER_PAGE = 9

// Words of a filter. Short plain text, so a huge value never reaches the database.
const filterSchema = z.string().trim().min(1).max(80)

export type ProjectFilter = { category?: string; technology?: string }

/** One value of a query parameter, or undefined when it is missing, empty, repeated or too long. */
export function parseFilterValue(value: unknown): string | undefined {
  const result = filterSchema.safeParse(value)
  return result.success ? result.data : undefined
}

/** Address of the project list for a page and a filter. The plain list keeps the /projects address. */
export function projectsHref(page = 1, { category, technology }: ProjectFilter = {}) {
  const query = new URLSearchParams()
  if (category) query.set('category', category)
  if (technology) query.set('technology', technology)
  if (page > 1) query.set('page', String(page))
  const text = query.toString()
  return text ? `/projects?${text}` : '/projects'
}
