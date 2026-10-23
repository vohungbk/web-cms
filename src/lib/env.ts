import { z } from 'zod'

/**
 * Server environment variables. Single source of truth for names and rules.
 * Keep .env.example in step with this schema (a test checks it).
 *
 * Error messages are written by hand on purpose: they must name the variable
 * and never include the value.
 */
export const envSchema = z.object({
  APP_ENV: z.enum(['local', 'staging', 'production'], {
    error: 'must be one of: local, staging, production',
  }),
  DATABASE_URL: z
    .string({ error: 'is required' })
    .min(1, { error: 'is required' })
    .refine((value) => /^postgres(ql)?:\/\//.test(value), {
      error: 'must be a PostgreSQL connection string (postgresql://...)',
    }),
  PAYLOAD_SECRET: z
    .string({ error: 'is required' })
    .min(32, { error: 'must be at least 32 characters' }),
  TEST_DATABASE_URL: z.string().optional(),
})

export type Env = z.infer<typeof envSchema>

export class EnvValidationError extends Error {
  readonly variables: string[]

  constructor(variables: string[], details: string[]) {
    super(
      `Invalid environment variables: ${details.join('; ')}. ` +
        'See .env.example for the list of variables and their purpose.',
    )
    this.name = 'EnvValidationError'
    this.variables = variables
  }
}

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source)
  if (result.success) return result.data

  const variables: string[] = []
  const details: string[] = []
  for (const issue of result.error.issues) {
    const name = String(issue.path[0] ?? 'UNKNOWN')
    // A missing variable gets a plain "is required" instead of the raw issue text.
    const missing = source[name] === undefined || source[name] === ''
    const reason = missing ? 'is required' : issue.message
    if (!variables.includes(name)) {
      variables.push(name)
      details.push(`${name} ${reason}`)
    }
  }
  throw new EnvValidationError(variables, details)
}

let cached: Env | undefined

/** Validate process.env once and return typed values. Throws EnvValidationError. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env)
  return cached
}
