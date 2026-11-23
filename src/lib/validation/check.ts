import type { z } from 'zod'

/** Runs a Zod schema and returns true when valid, otherwise the first message to show. */
export const check = (schema: z.ZodType, value: unknown): true | string => {
  const result = schema.safeParse(value)
  return result.success ? true : result.error.issues[0].message
}
