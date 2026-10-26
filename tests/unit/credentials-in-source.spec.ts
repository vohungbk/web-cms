import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()

// This is a narrow guard on the repo's own rule (.claude/rules/web-security.md), not a full
// secret detector. A tool such as gitleaks would cover more.
const PATTERNS = {
  // Same pattern as the security scan: a password-like name assigned a long quoted value.
  assignment: /(api_key|secret|password|token)[a-z_]*\s*[:=]\s*['"][^'"]{16,}['"]/i,
  // An env-style line with a value and no quotes, such as PAYLOAD_SECRET=abcdef123456.
  // Empty values and ${...}, $(...) and <...> placeholders are allowed.
  envValue:
    /^\s*(?:export\s+)?[A-Z0-9_]*(?:SECRET|PASSWORD|TOKEN|API_KEY)[A-Z0-9_]*\s*=\s*[^\s'"$<#][^\s]{7,}/,
  // A connection string with a user and a password: scheme://user:password@host.
  // A clear placeholder (password, <password>, ${PASSWORD}, ***) in an example is allowed.
  connectionString:
    /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s:@/]+:(?!password@|<[^>]*>@|\$\{?\w+\}?@|\*+@)[^\s@/]+@/i,
  // Tokens with a well-known prefix (GitHub, OpenAI style, AWS, Slack).
  knownToken:
    /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,})/,
}

type Kind = keyof typeof PATTERNS
const KINDS = Object.keys(PATTERNS) as Kind[]

// Tests hold fake passwords and fake connection strings on purpose, so those patterns skip them.
// A token with a real prefix is wrong anywhere, tests included.
const FAKE_VALUES_IN_TESTS: Kind[] = ['assignment', 'envValue', 'connectionString']
const NEVER_SCANNED = /^pnpm-lock\.yaml$|\.(png|jpe?g|gif|ico|woff2?|svg)$/

type Finding = { where: string; kind: Kind }

// Reports the file and line only, never the value.
function findCredentials(files: Record<string, string>): Finding[] {
  return Object.entries(files).flatMap(([file, text]) =>
    text.split('\n').flatMap((line, index) =>
      KINDS.filter((kind) => !(FAKE_VALUES_IN_TESTS.includes(kind) && file.startsWith('tests/')))
        .filter((kind) => PATTERNS[kind].test(line))
        .map((kind) => ({ where: `${file}:${index + 1}`, kind })),
    ),
  )
}

// Tracked files plus new files that are not ignored, so a secret is caught before it is committed.
function sourceFiles() {
  const names = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd: root,
    encoding: 'utf8',
  })
    .split('\n')
    .filter((name) => name && !NEVER_SCANNED.test(name))
  return Object.fromEntries(names.map((name) => [name, readFileSync(join(root, name), 'utf8')]))
}

describe('credentials in source control (CMS-F01-S08-AC02)', () => {
  const files = sourceFiles()
  const findings = findCredentials(files)
  const of = (kind: Kind) => findings.filter((finding) => finding.kind === kind)

  it('should scan the files of this repository', () => {
    expect(Object.keys(files)).toContain('package.json')
    expect(Object.keys(files).length).toBeGreaterThan(20)
  })

  it('should contain no hard-coded password, secret or token in source files', () => {
    expect([...of('assignment'), ...of('envValue')]).toEqual([])
  })

  it('should contain no connection string with a password', () => {
    expect(of('connectionString')).toEqual([])
  })

  it('should contain no token with a well-known prefix, tests included', () => {
    expect(of('knownToken')).toEqual([])
  })

  describe('the scan itself', () => {
    const flagged = (file: string, text: string, kind: Kind) =>
      expect(findCredentials({ [file]: text })).toEqual([{ where: `${file}:1`, kind }])

    it('should flag a password assigned in a source file', () => {
      flagged('src/example.ts', `const password = '${'x'.repeat(20)}'`, 'assignment')
    })

    it('should flag an unquoted secret value in an env-style file', () => {
      flagged('docs/example.env', 'PAYLOAD_SECRET=abcdef0123456789', 'envValue')
    })

    it('should flag a connection string that carries a password', () => {
      flagged(
        'docs/example.md',
        'postgresql://admin:hunter2@db.example.test/app',
        'connectionString',
      )
    })

    it('should flag a token with a well-known prefix even inside tests', () => {
      flagged('tests/unit/example.spec.ts', `const value = 'ghp_${'a'.repeat(24)}'`, 'knownToken')
    })

    it('should not flag fake values inside tests', () => {
      const text = [
        `const FAKE_PASSWORD = '${'x'.repeat(20)}'`,
        "const url = 'postgresql://user:fake@127.0.0.1:5432/web_cms_test'",
      ].join('\n')
      expect(findCredentials({ 'tests/unit/example.spec.ts': text })).toEqual([])
    })

    it('should accept placeholders, empty values and names without values', () => {
      expect(
        findCredentials({
          '.env.example':
            '# for example postgresql://user:password@host:5432/dbname\nPAYLOAD_SECRET=',
          'ci.yml': 'DATABASE_URL: postgresql://postgres@localhost:5432/web_cms_ci',
          'run.sh':
            'echo "PAYLOAD_SECRET=$(openssl rand -hex 32)"\nPAYLOAD_SECRET=${SECRET_FROM_VAULT}',
        }),
      ).toEqual([])
    })
  })
})
