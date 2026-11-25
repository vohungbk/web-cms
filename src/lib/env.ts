import { z } from 'zod'

/**
 * Server environment variables. Single source of truth for names and rules.
 * Keep .env.example in step with this schema (a test checks it).
 *
 * Error messages are written by hand on purpose: they must name the variable
 * and never include the value.
 */
function isSiteOrigin(value: string) {
  try {
    const url = new URL(value)
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.origin === value
  } catch {
    return false
  }
}

const optionalEmail = z
  .string()
  .optional()
  .refine((value) => !value || z.email().safeParse(value).success, {
    error: 'must be an email address',
  })

export const envSchema = z
  .object({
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
    // The public address of the site, for links in emails. Optional until emails are sent for real.
    SERVER_URL: z
      .string()
      .optional()
      .refine((value) => !value || isSiteOrigin(value), {
        error: 'must be an http(s) address with no path, for example https://cms.example.com',
      }),
    TEST_DATABASE_URL: z.string().optional(),
    // Token of the Vercel Blob store that holds uploaded media. Local development can leave it
    // out and keep files on disk. Staging and production need it (checked below).
    BLOB_READ_WRITE_TOKEN: z.string().optional(),
    // Where an accepted contact message goes: email, the database, or both (CMS-F09 R11, Q1).
    // An empty value counts as not set.
    CONTACT_DELIVERY_MODE: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .enum(['email', 'stored', 'both'], { error: 'must be one of: email, stored, both' })
        .default('both'),
    ),
    // Key of the email provider (Resend) and the address that receives contact messages (CMS-F09 Q2).
    // Both are secrets or personal data: server only, never read in a client component.
    RESEND_API_KEY: z.string().optional(),
    CONTACT_TO_EMAIL: optionalEmail,
    // The sender of those emails. Resend only sends from an address of a verified domain, so it is
    // set for staging and production. Without it the shared test sender of Resend is used.
    CONTACT_FROM_EMAIL: optionalEmail,
  })
  .superRefine((env, context) => {
    if (env.APP_ENV === 'production' && env.SERVER_URL && !env.SERVER_URL.startsWith('https://')) {
      context.addIssue({
        code: 'custom',
        path: ['SERVER_URL'],
        message: 'must start with https:// in production',
      })
    }
    // Vercel disk is temporary, so media must go to object storage outside local development.
    if (env.APP_ENV !== 'local' && !env.BLOB_READ_WRITE_TOKEN) {
      context.addIssue({
        code: 'custom',
        path: ['BLOB_READ_WRITE_TOKEN'],
        message: 'is required',
      })
    }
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
