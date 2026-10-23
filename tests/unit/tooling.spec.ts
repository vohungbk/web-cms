import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

describe('developer tooling', () => {
  it('should define typecheck, lint and format scripts', () => {
    expect(pkg.scripts.typecheck).toBeTruthy()
    expect(pkg.scripts.lint).toBeTruthy()
    expect(pkg.scripts.format).toBeTruthy()
    expect(pkg.scripts['format:check']).toBeTruthy()
  })

  it('should pin the Node version to one exact version', () => {
    expect(pkg.engines.node).toMatch(/^\d+\.\d+\.\d+$/)
  })

  it('should keep .nvmrc equal to the pinned Node version', () => {
    const nvmrc = readFileSync(join(root, '.nvmrc'), 'utf8').trim()
    expect(nvmrc).toBe(pkg.engines.node)
  })

  it('should pin the package manager to pnpm with an exact version', () => {
    expect(pkg.packageManager).toMatch(/^pnpm@\d+\.\d+\.\d+$/)
    expect(pkg.engines.pnpm).toBe(pkg.packageManager.replace('pnpm@', ''))
  })

  it('should not use pre-release versions for direct dependencies', () => {
    const all = { ...pkg.dependencies, ...pkg.devDependencies }
    for (const [name, version] of Object.entries<string>(all)) {
      expect(version, name).not.toMatch(/alpha|beta|rc|canary|next/i)
    }
  })
})
