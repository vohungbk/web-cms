import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8')

// Files of the public site. A size in px does not grow when the visitor enlarges the text, and a
// fixed line height in px makes enlarged text sit too close (PUB-F10-S10-AC01, AC02, AC03).
const PUBLIC_FILES = [
  'src/app/(frontend)/page.tsx',
  'src/app/(frontend)/[slug]/page.tsx',
  'src/app/(frontend)/blog/page.tsx',
  'src/app/(frontend)/blog/[slug]/page.tsx',
  'src/app/(frontend)/error.tsx',
  'src/components/BlockRenderer.tsx',
  'src/components/FormField.tsx',
  'src/components/MainMenu.tsx',
  'src/components/SiteHeader.tsx',
  'src/components/SiteFooter.tsx',
]

describe('text zoom (PUB-F10-S10)', () => {
  it.each(PUBLIC_FILES)('should size text and line height in rem in %s', (file) => {
    expect(read(file)).not.toMatch(/(?:text|leading)-\[[\d.]+px\]/)
  })
})

describe('reduced motion (PUB-F10-S08)', () => {
  const css = read('src/app/(frontend)/globals.css')
  const rule = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))

  it('should shorten animations and transitions when the visitor prefers reduced motion (AC01)', () => {
    expect(rule).toContain('animation-duration: 0.01ms !important')
    expect(rule).toContain('transition-duration: 0.01ms !important')
  })

  it('should play an endless animation once, not on a loop, with reduced motion (AC01)', () => {
    expect(rule).toContain('animation-iteration-count: 1 !important')
  })

  it('should keep the animations defined for visitors with no preference (AC02)', () => {
    expect(css).toContain('--animate-drawer-in: drawer-in 250ms ease-out')
  })
})
