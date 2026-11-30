import Image from 'next/image'

export type GalleryImage = {
  id?: string | null
  url: string
  alt: string
  width: number
  height: number
}

// Screenshots of a project (PRT-F04-S03): a grid, and a full-screen viewer when one is chosen. The
// viewer uses the browser's own popover, so it needs no client JavaScript (PUB-F12-S05): Escape or
// a click outside closes it, and focus goes back to the image that opened it. Every image keeps
// the alt text of the Media library.
export function ProjectGallery({ images }: { images: GalleryImage[] }) {
  return (
    <ul className="grid gap-4 tablet:grid-cols-2 tablet:gap-6 desktop:grid-cols-3">
      {images.map((item, index) => {
        const viewer = `gallery-viewer-${index}`
        return (
          <li key={item.id ?? item.url}>
            <button
              type="button"
              popoverTarget={viewer}
              popoverTargetAction="show"
              className="block aspect-video w-full cursor-zoom-in overflow-hidden rounded-card border border-border-200"
            >
              <Image
                src={item.url}
                alt={item.alt}
                width={item.width}
                height={item.height}
                sizes="(min-width: 1024px) 384px, (min-width: 640px) 50vw, 100vw"
                className="size-full object-cover"
              />
            </button>
            <div
              id={viewer}
              popover="auto"
              aria-label="Image viewer"
              className="m-auto max-h-dvh max-w-full bg-transparent p-4 backdrop:bg-black/80"
            >
              <div className="flex flex-col items-end gap-3">
                <button
                  type="button"
                  popoverTarget={viewer}
                  popoverTargetAction="hide"
                  className="inline-flex min-h-11 items-center rounded-control bg-white px-4 text-base leading-6 font-semibold text-text-900 hover:bg-surface-50"
                >
                  Close
                </button>
                <Image
                  src={item.url}
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  sizes="100vw"
                  className="h-auto max-h-[80dvh] w-[min(90vw,75rem)] rounded-card object-contain"
                />
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
