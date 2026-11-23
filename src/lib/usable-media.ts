import type { Media } from '@/payload-types'

// A file that is missing or has no size counts as no image (CMS-F07 E1, CMS-F08 E4). An id means
// the file was not loaded, so it counts as no image too.
export function usableMedia(media: number | Media | null | undefined) {
  if (typeof media !== 'object' || !media) return null
  return media.url && media.width && media.height ? media : null
}
