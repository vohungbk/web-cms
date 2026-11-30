import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { PAGE_BLOCKS } from '@/blocks/page-blocks'
import { MAX_BLOCKS } from '@/lib/blocks'
import { EnvValidationError, envSchema, parseEnv } from '@/lib/env'
import { MAX_ALT_TEXT_LENGTH } from '@/lib/validation/media-alt-text'
import { ALLOWED_IMAGE_TYPES } from '@/lib/validation/media-file-type'
import { MAX_FILE_SIZE_BYTES } from '@/lib/validation/media-file-size'
import { RESERVED_SLUGS } from '@/lib/validation/page'
import {
  HERO_BUTTON_LABEL_MAX,
  HERO_HEADING_MAX,
  HERO_SUBHEADING_MAX,
} from '@/lib/validation/page-blocks'
import { POST_AUTHOR_MAX, POST_EXCERPT_MAX } from '@/lib/validation/post'
import { SERVICE_SUMMARY_MAX } from '@/lib/validation/service'
import {
  CONTACT_PHONE_MAX,
  SEO_DESCRIPTION_MAX,
  SEO_TITLE_MAX,
  SITE_NAME_MAX,
  TAGLINE_MAX,
} from '@/lib/validation/site-settings'

const root = process.cwd()
const read = (file: string) => readFileSync(join(root, file), 'utf8')
const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string> }

// Used by the smoke test only. The app never reads them, so they are not in the schema.
const SMOKE_VARIABLES = ['SMOKE_BASE_URL', 'SMOKE_ADMIN_EMAIL', 'SMOKE_ADMIN_PASSWORD']
const SCHEMA_VARIABLES = Object.keys(envSchema.shape)

const markdownFiles = [
  'README.md',
  ...readdirSync(join(root, 'docs'))
    .filter((name) => name.endsWith('.md'))
    .map((name) => `docs/${name}`),
]

function section(text: string, heading: string) {
  const start = text.indexOf(`\n${heading}\n`)
  expect(start, `heading "${heading}" is missing`).toBeGreaterThanOrEqual(0)
  const rest = text.slice(start + heading.length + 2)
  const end = rest.search(/\n## /)
  return end === -1 ? rest : rest.slice(0, end)
}

describe('environment variables are documented (CMS-F13-S06)', () => {
  const environments = read('docs/environments.md')
  const tableNames = [
    ...section(environments, '## Variables').matchAll(/^\| `([A-Z0-9_]+)`/gm),
  ].map((match) => match[1])
  const exampleLines = [...read('.env.example').matchAll(/^([A-Z][A-Z0-9_]*)=(.*)$/gm)]

  it('should list in the table every variable the app reads, and no other (AC01, AC03)', () => {
    expect([...tableNames].sort()).toEqual([...SCHEMA_VARIABLES].sort())
  })

  it('should list every variable in the example file, plus the smoke test names (AC01, AC03)', () => {
    const names = exampleLines.map((match) => match[1])

    expect([...names].sort()).toEqual([...SCHEMA_VARIABLES, ...SMOKE_VARIABLES].sort())
  })

  it('should give each variable a purpose in the table (AC01)', () => {
    const rows = section(environments, '## Variables')
      .split('\n')
      .filter((line) => /^\| `[A-Z0-9_]+`/.test(line))

    for (const row of rows) {
      const purpose = row.split('|').map((cell) => cell.trim())[3]
      expect(purpose, row).toBeTruthy()
    }
  })

  it('should keep every value empty in the example file (AC02)', () => {
    const withValue = exampleLines
      .filter((match) => match[2].trim() !== '')
      .map((match) => match[1])

    expect(withValue).toEqual([])
  })

  it('should explain the smoke test names in the environment guide (AC01)', () => {
    for (const name of SMOKE_VARIABLES) expect(read('.env.example')).toContain(`${name}=`)
    expect(environments).toContain('SMOKE_')
  })
})

describe('local setup guide (CMS-F13-S05)', () => {
  const readme = read('README.md')
  const setup = section(readme, '## Getting started')

  it('should tell a new developer to set every variable the app needs to start (AC01, AC02)', () => {
    let required: string[] = []
    try {
      parseEnv({ APP_ENV: 'local' })
    } catch (error) {
      if (error instanceof EnvValidationError) required = error.variables
    }

    expect(required.length).toBeGreaterThan(0)
    for (const name of ['APP_ENV', ...required]) expect(setup, name).toContain(name)
  })

  it('should list the steps that start the project (AC02)', () => {
    for (const step of ['.env.example', 'pnpm migrate', 'pnpm dev', '/admin']) {
      expect(setup, step).toContain(step)
    }
  })

  it.each(markdownFiles)('should only name pnpm scripts that exist, in %s (AC02)', (file) => {
    const builtIn = ['install', 'exec', 'audit', 'outdated', 'add']
    const chunks = read(file).split('```')
    const inlineSpans = chunks
      .filter((_, index) => index % 2 === 0)
      .flatMap((chunk) => [...chunk.matchAll(/`([^`\n]+)`/g)].map((match) => match[1]))
    const codeLines = chunks
      .filter((_, index) => index % 2 === 1)
      .flatMap((chunk) => chunk.split('\n'))
    const names = [...inlineSpans, ...codeLines].flatMap((text) =>
      [...text.matchAll(/\bpnpm ([a-z][\w:-]*)/g)].map((match) => match[1]),
    )

    const unknown = names.filter((name) => !builtIn.includes(name) && !(name in pkg.scripts))
    expect(unknown).toEqual([])
  })

  it.each(markdownFiles)('should only link to files that exist, in %s (AC01)', (file) => {
    const links = [...read(file).matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)]
      .map((match) => match[1])
      .filter((target) => !/^[a-z]+:/.test(target))

    const missing = links.filter((target) => !existsSync(join(root, dirname(file), target)))
    expect(missing).toEqual([])
  })
})

describe('content editing guide (CMS-F13-S07)', () => {
  const guide = read('docs/content-editing.md')

  it('should have a part for pages, posts, services, media and settings (AC01)', () => {
    for (const heading of ['Pages', 'Posts', 'Services', 'Media', 'Site Settings']) {
      expect(guide, heading).toContain(`\n## ${heading}\n`)
    }
  })

  it('should be linked from the README (AC01)', () => {
    expect(read('README.md')).toContain('docs/content-editing.md')
  })

  it('should name every block an administrator can add (AC01)', () => {
    for (const block of PAGE_BLOCKS) {
      const label = typeof block.labels?.singular === 'string' ? block.labels.singular : block.slug
      expect(guide, label).toContain(label)
    }
  })

  it('should state the same limits as the code (AC01)', () => {
    const limits = {
      blocks: MAX_BLOCKS,
      heroHeading: HERO_HEADING_MAX,
      heroSubheading: HERO_SUBHEADING_MAX,
      heroButtonLabel: HERO_BUTTON_LABEL_MAX,
      postExcerpt: POST_EXCERPT_MAX,
      postAuthor: POST_AUTHOR_MAX,
      serviceSummary: SERVICE_SUMMARY_MAX,
      altText: MAX_ALT_TEXT_LENGTH,
      siteName: SITE_NAME_MAX,
      tagline: TAGLINE_MAX,
      phone: CONTACT_PHONE_MAX,
      seoTitle: SEO_TITLE_MAX,
      seoDescription: SEO_DESCRIPTION_MAX,
    }

    for (const [name, value] of Object.entries(limits)) {
      expect(guide, name).toMatch(new RegExp(`\\b${value}\\b`))
    }
    expect(guide).toContain(`${MAX_FILE_SIZE_BYTES / 1024 / 1024} MB`)
  })

  it('should name the allowed image types and the reserved slugs (AC01)', () => {
    for (const type of ALLOWED_IMAGE_TYPES) {
      expect(guide.toLowerCase(), type).toContain(type.replace('image/', ''))
    }
    for (const slug of RESERVED_SLUGS) expect(guide, slug).toContain(`\`${slug}\``)
  })

  it('should end with the steps to publish a page and a post (AC02)', () => {
    const walkthrough = section(guide, '## Publish a page and a post: a short walk-through')

    expect(walkthrough).toContain('Pages')
    expect(walkthrough).toContain('Posts')
    expect(walkthrough).toContain('Publish')
  })
})

describe('deployment, rollback and backup guides (CMS-F13-S08, S09)', () => {
  const deployment = read('docs/deployment.md')
  const backup = read('docs/backup-recovery.md')

  it('should document the deployment steps (S08-AC01)', () => {
    expect(section(deployment, '## Deploy')).toContain('pnpm migrate')
  })

  it('should document a rollback by redeploying the previous deployment in Vercel (S08-AC02, AC04)', () => {
    const rollback = section(deployment, '## Roll back')

    expect(rollback).toContain('Instant Rollback')
    expect(rollback).toContain('Confirm Rollback')
    expect(rollback).toContain('database')
  })

  it('should document who looks after backups and recovery (S09-AC01, AC02)', () => {
    expect(backup).toContain('\n## Who is responsible\n')
    expect(section(backup, '## Backup')).toContain('daily')
    expect(section(backup, '## Recovery')).toContain('Restore')
  })

  it('should describe a restore test before launch (S09-AC03)', () => {
    expect(section(backup, '## Test the restore before launch')).toContain('Last restore test')
  })

  it('should link the backup guide from the README (S09-AC01)', () => {
    expect(read('README.md')).toContain('docs/backup-recovery.md')
  })
})
