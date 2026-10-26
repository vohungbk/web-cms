import { spawnSync } from 'node:child_process'
import { accessSync, constants, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const skills = ['implement-story', 'create-pr', 'write-tests-from-scenarios']

function readSkill(name: string) {
  const text = readFileSync(join(root, '.claude/skills', name, 'SKILL.md'), 'utf8')
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text)
  if (!match) throw new Error(`${name}: missing frontmatter`)
  return { meta: parse(match[1] as string) as Record<string, string>, body: match[2] as string }
}

describe.each(skills)('project skill %s', (name) => {
  const { meta, body } = readSkill(name)

  it('should have a name that matches its folder', () => {
    expect(meta.name).toBe(name)
  })

  it('should describe when to use it', () => {
    expect(meta.description).toMatch(/Use when/)
    expect(body).toMatch(/^## When to use$/m)
    expect(body).toMatch(/^## When not to use$/m)
  })

  it('should forbid switching the GitHub account', () => {
    expect(body).toContain('gh auth switch')
  })

  it('should read the ticket with gh issue view', () => {
    expect(body).toContain('gh issue view')
  })
})

describe('implement-story', () => {
  const { body } = readSkill('implement-story')

  it('should read acceptance criteria and test scenarios', () => {
    expect(body).toMatch(/acceptance criteria/i)
    expect(body).toMatch(/test scenarios/i)
  })

  it('should link the ticket in the pull request', () => {
    expect(body).toContain('Closes #<n>')
  })

  it('should plan first and stop at a hard gate until the user types approve', () => {
    expect(body).toContain('## Phase 3: HARD GATE')
    expect(body).toContain('No code before the user types `approve`')
    expect(body).toContain('Do not edit any file in this phase')
  })

  it('should stop when the working tree has uncommitted changes', () => {
    expect(body).toMatch(/uncommitted changes, stop and ask the user/)
  })

  it('should not commit or push unless the user asks', () => {
    expect(body).toContain('Do not commit or push unless the user asks')
  })

  it('should not stop other processes by name', () => {
    expect(body).toContain('Do not use `pkill` by name')
  })

  it('should ask before pushing and never merge', () => {
    expect(body).toMatch(/Ask the user before pushing/)
    expect(body).toMatch(/Do not merge/)
  })

  it('should update the board status as work moves', () => {
    for (const status of ['In progress', 'In review', 'Done']) {
      expect(body, status).toContain(status)
    }
  })
})

describe('implement-story test runs', () => {
  const { body } = readSkill('implement-story')

  it('should stop after 3 failed runs instead of looping on probe, fix and rerun', () => {
    expect(body).toMatch(/\*\*Failure limit\.\*\*/)
    expect(body).toMatch(/3 failed runs in total/)
    expect(body).toMatch(/loop of probe, fix and rerun/)
  })

  it('should run only the tests the change affects, and only in this skill', () => {
    expect(body).toContain('pnpm test --changed main')
    expect(body).toContain('pnpm test:e2e --only-changed=main')
    expect(body).toMatch(/run only the tests the change affects, not the whole suite/i)
    expect(body).toMatch(/Tests run here and only here/)
    expect(body).toMatch(/Tests run once, in step 6 of this skill, and nowhere else/)
  })
})

describe('create-pr', () => {
  const { body } = readSkill('create-pr')

  it('should not mention tests at all', () => {
    expect(body).not.toMatch(/\btests?\b|vitest|playwright|e2e/i)
  })

  it('should not edit code', () => {
    expect(body).toMatch(/never edits code/)
  })

  it('should stop when a verification step fails', () => {
    expect(body).toContain('If any is not 0, stop. Do not open the PR.')
  })

  it('should link the ticket and use the PR template', () => {
    expect(body).toContain('Closes #<number>')
    expect(body).toContain('.github/PULL_REQUEST_TEMPLATE.md')
  })

  it('should never merge, enable auto-merge or force push', () => {
    expect(body).toContain('Never force push')
    expect(body).toContain('Never enable auto-merge')
    expect(body).toContain('Never merge the pull request')
  })

  it('should ask which base to use when the branch is stacked', () => {
    expect(body).toMatch(/stacked branch/)
  })

  it('should not block on audit findings already listed in the README', () => {
    expect(body).toContain('Known audit findings')
  })

  it('should keep screenshots off the PR branch and out of public repos without asking', () => {
    expect(body).toContain('Screenshots are never committed to the PR branch')
    expect(body).toContain('ask the user before uploading any image')
  })

  it('should stop only its own dev server', () => {
    expect(body).toContain('Do not use `pkill` by name')
  })

  it('should move the board to In review', () => {
    expect(body).toContain('"In review"')
  })
})

describe('write-tests-from-scenarios', () => {
  const { body } = readSkill('write-tests-from-scenarios')

  it('should map scenarios to Vitest and Playwright', () => {
    expect(body).toContain('Vitest')
    expect(body).toContain('Playwright')
  })

  it('should not run any test itself', () => {
    expect(body).toMatch(/Do not run any test in this skill/)
    expect(body).not.toMatch(/^pnpm test( |$)/m)
  })

  it('should require edge cases beyond the happy path', () => {
    expect(body).toMatch(/at least two edge cases/)
  })
})

describe('set-board-status.sh', () => {
  const script = '.claude/skills/implement-story/scripts/set-board-status.sh'

  it('should exist and be executable', () => {
    expect(existsSync(join(root, script))).toBe(true)
    expect(() => accessSync(join(root, script), constants.X_OK)).not.toThrow()
  })

  it('should reject an unknown status without calling GitHub', () => {
    const result = spawnSync(join(root, script), ['313', 'Finished'], { encoding: 'utf8' })
    expect(result.status).toBe(2)
    expect(result.stderr).toContain('Invalid status')
  })

  it('should print usage when arguments are missing', () => {
    const result = spawnSync(join(root, script), [], { encoding: 'utf8' })
    expect(result.status).toBe(2)
    expect(result.stderr).toContain('Usage')
  })

  it('should reject a non-numeric issue number', () => {
    const result = spawnSync(join(root, script), ['abc', 'Done'], { encoding: 'utf8' })
    expect(result.status).toBe(2)
  })
})

describe('skills are documented', () => {
  it.each(skills)('should list %s in CLAUDE.md and README.md', (name) => {
    expect(readFileSync(join(root, 'CLAUDE.md'), 'utf8')).toContain(`\`${name}\``)
    expect(readFileSync(join(root, 'README.md'), 'utf8')).toContain(`\`${name}\``)
  })
})
