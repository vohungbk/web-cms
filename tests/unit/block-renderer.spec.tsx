import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { BlockRenderer } from '@/components/BlockRenderer'

const types = (container: HTMLElement) =>
  [...container.querySelectorAll('section')].map((s) => s.dataset.blockType)

describe('block renderer (CMS-F03-S03-AC03)', () => {
  it('should render the blocks in the stored order', () => {
    const { container } = render(
      <BlockRenderer
        blocks={[
          { id: '1', blockType: 'cta' },
          { id: '2', blockType: 'hero' },
          { id: '3', blockType: 'richText' },
        ]}
      />,
    )
    expect(types(container)).toEqual(['cta', 'hero', 'richText'])
  })

  it('should skip a block of a removed type and keep the rest (CMS-F03-S11-AC02)', () => {
    const { container } = render(
      <BlockRenderer
        blocks={[
          { id: '1', blockType: 'hero' },
          { id: '2', blockType: 'gallery' } as never,
          { id: '3', blockType: 'cta' },
        ]}
      />,
    )
    expect(types(container)).toEqual(['hero', 'cta'])
  })

  it('should render nothing for a page with no blocks', () => {
    const { container } = render(<BlockRenderer blocks={null} />)
    expect(container.querySelectorAll('section')).toHaveLength(0)
  })
})
