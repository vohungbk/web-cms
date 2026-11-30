import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const read = (file: string) => readFileSync(join(root, file), 'utf8')

const pkg = JSON.parse(read('package.json')) as {
  scripts: Record<string, string>
  engines: { node: string; pnpm: string }
  packageManager: string
}
const vercel = JSON.parse(read('vercel.json')) as { buildCommand: string; installCommand: string }

describe('release gates (CMS-F13-S01-AC02, AC03)', () => {
  // Every step is joined with "&&", so a failed step stops the chain and nothing after it runs.
  it('should run type check and lint before the build on Vercel, so a failure stops the release', () => {
    expect(vercel.buildCommand.split(' && ')).toEqual([
      'pnpm typecheck',
      'pnpm lint',
      'pnpm migrate',
      'pnpm build',
    ])
  })

  it('should have one release command that runs every gate and stops at the first failure', () => {
    expect(pkg.scripts['release:check'].split(' && ')).toEqual([
      'pnpm typecheck',
      'pnpm lint',
      'pnpm format:check',
      'pnpm test',
      'pnpm build',
    ])
  })

  it('should run the same gates in CI before a change can merge', () => {
    const ci = read('.github/workflows/ci.yml')

    for (const step of ['pnpm typecheck', 'pnpm lint', 'pnpm test', 'pnpm build']) {
      expect(ci).toContain(`run: ${step}`)
    }
  })
})

describe('build in the target environment (CMS-F13-S01-AC04)', () => {
  it('should pin the same Node and pnpm versions for the build everywhere', () => {
    expect(read('.nvmrc').trim()).toBe(pkg.engines.node)
    expect(pkg.packageManager).toBe(`pnpm@${pkg.engines.pnpm}`)
  })

  it('should install from the lockfile on Vercel', () => {
    expect(vercel.installCommand).toContain('--frozen-lockfile')
  })
})

describe('secrets stay out of source control and the browser (CMS-F13-S03-AC01, AC04)', () => {
  const isIgnored = (file: string) => {
    try {
      execFileSync('git', ['check-ignore', '-q', file], { cwd: root })
      return true
    } catch {
      return false
    }
  }

  it('should ignore every env file except the example', () => {
    expect(isIgnored('.env')).toBe(true)
    expect(isIgnored('.env.production')).toBe(true)
    expect(isIgnored('.env.example')).toBe(false)
  })

  it('should not give any variable of the example file a public prefix', () => {
    const names = read('.env.example').match(/^[A-Z][A-Z0-9_]*(?==)/gm) ?? []

    expect(names.length).toBeGreaterThan(0)
    expect(names.filter((name) => name.startsWith('NEXT_PUBLIC_'))).toEqual([])
  })

  it('should not read secrets in the browser: no public prefix in code, no env access in client files', () => {
    const files = readdirSync(join(root, 'src'), { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.tsx?$/.test(file) && !file.startsWith('migrations'))
      .map((file) => ({ file, text: read(join('src', file)) }))
    const isClient = (text: string) => /^\s*['"]use client['"]/.test(text)

    expect(
      files.filter(({ text }) => text.includes('NEXT_PUBLIC_')).map(({ file }) => file),
    ).toEqual([])
    expect(
      files
        .filter(({ text }) => isClient(text))
        .filter(({ text }) =>
          /process\.env|from '@\/lib\/env'|from '@\/payload\.config'/.test(text),
        )
        .map(({ file }) => file),
    ).toEqual([])
  })
})
