import Image from 'next/image'

import type { Media } from '@/payload-types'

// Public output of a media item (CMS-F06-S05 AC03, S11). next/image serves resized copies through
// /_next/image, so the original file is never sent to visitors (R10). `sizes` lets the browser pick
// the smallest copy that fits the layout.
// A decorative image has an empty alt, so assistive tools skip it (PUB-F10-S07-AC02). The CMS alt
// stays required: the image is decorative because of where it sits (next to text that says the
// same), not because of the media item.
export function MediaImage({
  media,
  sizes = '(min-width: 1024px) 768px, 100vw',
  decorative = false,
  priority = false,
}: {
  media: Pick<Media, 'url' | 'alt' | 'caption' | 'width' | 'height'>
  sizes?: string
  decorative?: boolean
  // The image of the first screen loads first, so the largest paint is not delayed.
  priority?: boolean
}) {
  if (!media.url || !media.width || !media.height) return null

  const image = (
    <Image
      src={media.url}
      alt={decorative ? '' : media.alt}
      width={media.width}
      height={media.height}
      sizes={sizes}
      priority={priority}
      className="h-auto w-full"
    />
  )

  if (!media.caption) return image

  return (
    <figure>
      {image}
      <figcaption className="mt-2 text-base text-text-900">{media.caption}</figcaption>
    </figure>
  )
}
