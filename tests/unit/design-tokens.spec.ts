import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'src/app/(frontend)/globals.css'), 'utf8')

const colors: Record<string, string> = {
  'primary-50': '#eef3ff',
  'primary-600': '#1f4fd8',
  'primary-700': '#1a40ae',
  'accent-600': '#0f766e',
  'text-900': '#111827',
  'text-600': '#4b5563',
  'text-400': '#9ca3af',
  'border-200': '#e5e7eb',
  'border-300': '#d1d5db',
  'surface-50': '#f9fafb',
  'success-700': '#15803d',
  'success-50': '#f0fdf4',
  'error-700': '#b91c1c',
  'error-50': '#fef2f2',
  'warning-700': '#b45309',
}

describe('design tokens', () => {
  it.each(Object.entries(colors))('should define color %s as %s', (name, hex) => {
    expect(css).toContain(`--color-${name}: ${hex};`)
  })

  it('should define control and card radius', () => {
    expect(css).toContain('--radius-control: 8px;')
    expect(css).toContain('--radius-card: 12px;')
  })

  it('should define tablet and desktop breakpoints at 640 and 1024', () => {
    expect(css).toContain('--breakpoint-tablet: 640px;')
    expect(css).toContain('--breakpoint-desktop: 1024px;')
  })

  it('should draw a 2 px primary focus ring with a 2 px offset on every focused element (PUB-F10-S04-AC01)', () => {
    expect(css).toMatch(
      /:focus-visible\s*{\s*outline: 2px solid var\(--color-primary-600\);\s*outline-offset: 2px;\s*}/,
    )
  })

  it('should not remove the focus outline anywhere (PUB-F10-S04-AC03)', () => {
    expect(css).not.toMatch(/outline:\s*(none|0)/)
  })

  it('should wrap long words so content does not overflow the page', () => {
    expect(css).toContain('overflow-wrap: anywhere;')
  })

  it('should animate the menu drawer and switch animation off for reduced motion', () => {
    expect(css).toContain('--animate-drawer-in:')
    expect(css).toContain('--animate-drawer-out:')
    expect(css).toContain('prefers-reduced-motion: reduce')
  })

  it('should use Inter as the base font', () => {
    expect(css).toContain("'Inter Variable'")
  })
})
