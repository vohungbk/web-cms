import { postgresAdapter } from '@payloadcms/db-postgres'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import path from 'path'
import { buildConfig, defaultLoggerOptions } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Categories } from './collections/Categories'
import { ContactRateLimits } from './collections/ContactRateLimits'
import { ContactSubmissions } from './collections/ContactSubmissions'
import { Media } from './collections/Media'
import { SiteSettings } from './globals/SiteSettings'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Projects } from './collections/Projects'
import { Services } from './collections/Services'
import { Users } from './collections/Users'
import { emailFor } from './lib/email'
import { getEnv } from './lib/env'
import { serializeLogError } from './lib/log-redaction'
import { defaultRichTextEditor } from './lib/rich-text-editor'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const env = getEnv()

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [
    Users,
    Pages,
    Posts,
    Services,
    Categories,
    Media,
    Projects,
    ContactSubmissions,
    ContactRateLimits,
  ],
  globals: [SiteSettings],
  editor: defaultRichTextEditor,
  // Same output as Payload's default logger, with database values removed from errors (CMS-F13-S11).
  logger: {
    options: { serializers: { err: serializeLogError } },
    destination: defaultLoggerOptions,
  },
  secret: env.PAYLOAD_SECRET,
  serverURL: env.SERVER_URL ?? '',
  email: emailFor(env.APP_ENV),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: env.DATABASE_URL,
    },
    // Schema changes go through migrations (pnpm migrate), not automatic push.
    push: false,
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  sharp,
  plugins: [
    // Media goes to Vercel Blob when a token is set. Without one (local only), it stays on disk.
    vercelBlobStorage({
      enabled: Boolean(env.BLOB_READ_WRITE_TOKEN),
      // Add the storage fields (such as _objectKey) even when the plugin is off, so the schema and
      // the migrations are the same locally and where the token is set.
      alwaysInsertFields: true,
      collections: { media: true },
      // The plugin needs a string. '' is safe: with no token the plugin is disabled.
      token: env.BLOB_READ_WRITE_TOKEN ?? '',
    }),
  ],
})
