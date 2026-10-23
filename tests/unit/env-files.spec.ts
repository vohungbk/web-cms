import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { envSchema } from '@/lib/env'

const root = process.cwd()
const example = readFileSync(join(root, '.env.example'), 'utf8')
const assignments = example
  .split('\n')
  .filter((line) => /^[A-Z][A-Z0-9_]*=/.test(line))
  .map((line) => line.split('=') as [string, ...string[]])

describe('.env.example', () => {
  it('should list exactly the variables in the schema', () => {
    const listed = assignments.map(([name]) => name).sort()
    expect(listed).toEqual(Object.keys(envSchema.shape).sort())
  })

  it('should contain names only, with no values', () => {
    for (const line of example.split('\n').filter((l) => /^[A-Z][A-Z0-9_]*=/.test(l))) {
      expect(line, line).toMatch(/^[A-Z][A-Z0-9_]*=$/)
    }
  })

  it('should describe each variable with a comment line above it', () => {
    const lines = example.split('\n')
    for (const [name] of assignments) {
      const index = lines.findIndex((l) => l.startsWith(`${name}=`))
      expect(lines[index - 1], name).toMatch(/^# \S/)
    }
  })
})

describe('secrets in source control', () => {
  it('should track no env file except .env.example', () => {
    const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
      .split('\n')
      .filter((file) => /(^|\/)\.env(\.|$)/.test(file))
    expect(tracked).toEqual(['.env.example'])
  })

  it('should ignore local env files in .gitignore', () => {
    const ignore = readFileSync(join(root, '.gitignore'), 'utf8')
    expect(ignore).toMatch(/^\.env$/m)
    expect(ignore).toMatch(/^!\.env\.example$/m)
  })
})
