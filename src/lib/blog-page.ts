import { z } from 'zod'

// "?page=" of the Blog. A positive whole number, at most 6 digits so a huge value never reaches
// the database. No value means the first page.
const pageSchema = z
  .string()
  .regex(/^[1-9]\d{0,5}$/)
  .transform(Number)

/** The page number asked for, or null when the value is not a valid page number (404). */
export function parseBlogPage(value: unknown): number | null {
  if (value === undefined) return 1
  const result = pageSchema.safeParse(value)
  return result.success ? result.data : null
}

/** Address of one page of the Blog. The first page keeps the plain /blog address. */
export const blogPageHref = (page: number) => (page === 1 ? '/blog' : `/blog?page=${page}`)
