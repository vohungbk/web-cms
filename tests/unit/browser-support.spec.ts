import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const { browserslist } = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as {
  browserslist: string[]
}

describe('supported browsers (PUB-F10-S09-AC03)', () => {
  it('should support the latest two versions of Chrome, Edge, Firefox, Safari, Chrome on Android and Safari on iOS', () => {
    expect(browserslist).toEqual([
      'last 2 chrome versions',
      'last 2 edge versions',
      'last 2 firefox versions',
      'last 2 safari versions',
      'last 2 and_chr versions',
      'last 2 ios_saf versions',
    ])
  })
})
