import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { MediaImage } from '@/components/MediaImage'

const media = { url: '/media/a.png', alt: 'A cat', caption: null, width: 100, height: 80 }

describe('media image (PUB-F10-S07)', () => {
  it('should output the alt text saved in the CMS (S07-AC01, AC03)', () => {
    const { container } = render(<MediaImage media={media} />)

    expect(container.querySelector('img')?.getAttribute('alt')).toBe('A cat')
  })

  it('should output an empty alt text for a decorative image (S07-AC02)', () => {
    const { container } = render(<MediaImage media={media} decorative />)

    expect(container.querySelector('img')?.getAttribute('alt')).toBe('')
  })

  it('should keep the alt text when the image has a caption', () => {
    const { container } = render(<MediaImage media={{ ...media, caption: 'Cat on a sofa' }} />)

    expect(container.querySelector('figure img')?.getAttribute('alt')).toBe('A cat')
    expect(container.querySelector('figcaption')?.textContent).toBe('Cat on a sofa')
  })
})
