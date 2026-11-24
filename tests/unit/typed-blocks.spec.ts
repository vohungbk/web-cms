import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { PAGE_BLOCK_SLUGS } from '@/blocks/page-blocks'

const src = join(process.cwd(), 'src')
const GENERATED = 'payload-types.ts'

function sourceFiles() {
  return readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.endsWith(GENERATED))
    .map((file) => ({ file, text: readFileSync(join(src, file), 'utf8') }))
}

describe('typed block data (PUB-F08-S13)', () => {
  it('should have a generated type for every block the renderer supports (AC01, AC03)', () => {
    const generated = readFileSync(join(src, GENERATED), 'utf8')
    for (const slug of PAGE_BLOCK_SLUGS) {
      expect(generated, slug).toContain(`blockType: '${slug}'`)
    }
  })

  it('should not declare a block type by hand next to the generated ones (AC02)', () => {
    const handWritten = sourceFiles().filter(({ text }) => /blockType\??\s*:\s*['"]/.test(text))
    expect(handWritten.map(({ file }) => file)).toEqual([])
  })

  it('should take the block type of the renderer from the generated Page type (AC01)', () => {
    const renderer = readFileSync(join(src, 'components', 'BlockRenderer.tsx'), 'utf8')
    expect(renderer).toMatch(/import type \{ Page \} from '@\/payload-types'/)
  })
})
