import { accessSync, constants, existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const read = (file: string) => readFileSync(join(root, file), 'utf8')

describe('Claude Code harness', () => {
  const claudeMd = read('CLAUDE.md')

  it('should describe the stack and the build and test commands in CLAUDE.md', () => {
    for (const text of [
      'Next.js',
      'Payload',
      'PostgreSQL',
      'pnpm build',
      'pnpm test',
      'pnpm lint',
    ]) {
      expect(claudeMd, text).toContain(text)
    }
  })

  it('should say that tests run once, in implement-story, and nowhere else', () => {
    expect(claudeMd).toMatch(/Tests run once, there, and only the tests the change affects/)
    expect(claudeMd).toMatch(/Nothing else runs tests: not `create-pr`, not the push hook/)
    expect(read('.claude/rules/git-workflow.md')).toMatch(/Do not run tests again to open the PR/)
  })

  it('should import only rule files that exist', () => {
    const imports = [...claudeMd.matchAll(/^@(\S+)$/gm)].map((m) => m[1] as string)
    expect(imports.length).toBeGreaterThan(0)
    for (const file of imports) {
      expect(existsSync(join(root, file)), file).toBe(true)
    }
  })

  it('should include git workflow, security and coding rules', () => {
    for (const file of [
      '.claude/rules/git-workflow.md',
      '.claude/rules/web-security.md',
      '.claude/rules/typescript-standards.md',
      '.claude/rules/definition-of-done.md',
    ]) {
      expect(claudeMd).toContain(`@${file}`)
    }
  })

  it('should keep the account safety rules in the git workflow', () => {
    const rules = read('.claude/rules/git-workflow.md')
    expect(rules).toContain('gh auth switch')
    expect(rules).toContain('Never force push')
  })
})

describe('Claude settings and hooks', () => {
  const settings = JSON.parse(read('.claude/settings.json'))

  it('should deny reading and editing real env files', () => {
    expect(settings.permissions.deny).toContain('Read(.env)')
    expect(settings.permissions.deny).toContain('Edit(.env)')
  })

  it('should not deny reading .env.example', () => {
    const blocksExample = settings.permissions.deny.some(
      (rule: string) => rule === 'Read(.env.*)' || rule.includes('.env.example'),
    )
    expect(blocksExample).toBe(false)
  })

  it('should deny force push and pushing to main', () => {
    expect(settings.permissions.deny).toContain('Bash(git push --force:*)')
    expect(settings.permissions.deny).toContain('Bash(git push origin main:*)')
  })

  it('should deny switching the GitHub account', () => {
    expect(settings.permissions.deny).toContain('Bash(gh auth switch:*)')
  })

  it('should point every configured hook at an existing executable script', () => {
    const commands: string[] = Object.values<{ hooks: { command: string }[] }[]>(settings.hooks)
      .flat()
      .flatMap((entry) => entry.hooks.map((hook) => hook.command))
    expect(commands.length).toBeGreaterThan(0)
    for (const command of commands) {
      const file = command.replace(/"/g, '').replace('$CLAUDE_PROJECT_DIR/', '')
      expect(existsSync(join(root, file)), file).toBe(true)
      expect(() => accessSync(join(root, file), constants.X_OK), file).not.toThrow()
    }
  })

  it('should make git hooks and Claude scripts executable', () => {
    for (const dir of ['.githooks', '.claude/bin', '.claude/hooks']) {
      for (const name of readdirSync(join(root, dir))) {
        expect(
          () => accessSync(join(root, dir, name), constants.X_OK),
          `${dir}/${name}`,
        ).not.toThrow()
      }
    }
  })
})

describe('pre-push hook', () => {
  const hook = read('.githooks/pre-push')

  it('should check types, lint and format but run no tests', () => {
    expect(hook).toContain('pnpm typecheck')
    expect(hook).toContain('pnpm lint')
    expect(hook).toContain('pnpm format:check')
    expect(hook).not.toMatch(/pnpm test/)
  })
})
