import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const workflow = parse(readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8'))
const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'))

type Step = { run?: string; uses?: string }
const runs = (job: string): string[] =>
  (workflow.jobs[job].steps as Step[]).flatMap((step) => (step.run ? [step.run] : []))

describe('CI workflow', () => {
  it('should run on pull requests and on pushes to main', () => {
    expect(workflow.on).toHaveProperty('pull_request')
    expect(workflow.on.push.branches).toContain('main')
  })

  it.each(['pnpm typecheck', 'pnpm lint', 'pnpm test', 'pnpm build'])(
    'should run %s in the Checks job',
    (command) => {
      expect(runs('checks')).toContain(command)
    },
  )

  it('should name the jobs Checks and E2E so they can be required', () => {
    expect(workflow.jobs.checks.name).toBe('Checks')
    expect(workflow.jobs.e2e.name).toBe('E2E')
  })

  it('should install from the lockfile only', () => {
    expect(runs('checks')).toContain('pnpm install --frozen-lockfile')
  })

  it('should give the workflow read-only repository permissions', () => {
    expect(workflow.permissions).toEqual({ contents: 'read' })
  })

  it('should not write a password in any connection string', () => {
    const text = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8')
    const urls = text.match(/postgres(ql)?:\/\/\S+/g) ?? []
    expect(urls.length).toBeGreaterThan(0)
    for (const url of urls) {
      expect(url, url).not.toMatch(/^postgres(ql)?:\/\/[^@/\s]*:[^@/\s]*@/)
    }
  })

  it('should use trust auth for the throwaway Postgres service instead of a password', () => {
    for (const job of ['checks', 'e2e']) {
      const env = workflow.jobs[job].services.postgres.env
      expect(env.POSTGRES_HOST_AUTH_METHOD, job).toBe('trust')
      expect(env, job).not.toHaveProperty('POSTGRES_PASSWORD')
    }
  })

  it('should not contain a real secret reference', () => {
    const text = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8')
    expect(text).not.toMatch(/secrets\./)
  })
})

describe('Vercel config', () => {
  it('should migrate and then build', () => {
    expect(vercel.buildCommand).toBe('pnpm migrate && pnpm build')
  })

  it('should install from the lockfile only', () => {
    expect(vercel.installCommand).toContain('--frozen-lockfile')
  })
})
