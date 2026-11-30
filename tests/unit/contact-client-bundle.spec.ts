import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// PUB-F06-S11 AC01, AC02: the code the browser gets never imports the modules that hold delivery
// credentials. The walk starts at the Contact form and follows imports, and stops at the server
// action file ('use server'), which is the only way the form reaches the server.
const SRC = path.resolve(__dirname, '../../src')
const SERVER_ONLY = [
  'lib/env',
  'lib/contact-email',
  'lib/contact-delivery',
  'lib/contact-handler',
  'lib/contact-rate-limit',
  'payload.config',
]
const EXTENSIONS = ['.ts', '.tsx', '/index.ts', '/index.tsx']

const resolveImport = (specifier: string) => {
  const base = path.join(SRC, specifier.slice(2))
  return EXTENSIONS.map((extension) => base + extension).find(existsSync)
}

function clientImports(entry: string, seen = new Set<string>()) {
  if (seen.has(entry)) return seen
  seen.add(entry)
  const source = readFileSync(entry, 'utf8')
  if (/^\s*['"]use server['"]/.test(source)) return seen
  for (const [, specifier] of source.matchAll(/from\s+['"](@\/[^'"]+)['"]/g)) {
    const file = resolveImport(specifier)
    if (file) clientImports(file, seen)
  }
  return seen
}

describe('contact form client code (PUB-F06-S11 AC01, AC02)', () => {
  it('should not import any module that reads delivery credentials', () => {
    const files = [...clientImports(path.join(SRC, 'components/ContactForm.tsx'))]
    const relative = files.map((file) => path.relative(SRC, file).replace(/\.tsx?$/, ''))

    expect(files.length).toBeGreaterThan(3)
    for (const name of SERVER_ONLY) expect(relative).not.toContain(name)
  })

  it('should not read process.env in any client file', () => {
    for (const file of clientImports(path.join(SRC, 'components/ContactForm.tsx'))) {
      expect(readFileSync(file, 'utf8')).not.toMatch(/process\.env/)
    }
  })
})
