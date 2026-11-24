import { CARD, CARD_LIST } from '@/components/HomeSections'

export const BLOG_LIST = `${CARD_LIST} desktop:gap-y-8`

// Loading state of the Figma Blog frames (PUB-F04-S07-AC01): 6 card skeletons with an image block
// and 5 text bars, in the same grid as the real list so nothing jumps when the posts arrive. The
// skeleton has no pagination. The frame shows no animation, the pulse follows PageLoading.
const BARS = ['h-6 w-full', 'h-6 w-2/3', 'h-4 w-full', 'h-4 w-[70%]', 'h-3.5 w-[36%]']

export function BlogSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading</span>
      <ul aria-hidden="true" className={BLOG_LIST}>
        {Array.from({ length: 6 }, (_, index) => (
          <li key={index} className={`${CARD} overflow-hidden`}>
            <div className="aspect-video animate-pulse rounded-control bg-border-200" />
            <div className="flex flex-col gap-3 p-6">
              {BARS.map((bar) => (
                <div key={bar} className={`${bar} animate-pulse rounded-control bg-border-200`} />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

// Empty state of the Figma Blog frames (PUB-F04-S04): a friendly panel, no error. The panel keeps
// its minimum height of 320 px so the layout stays intact (E1).
export function BlogEmpty() {
  return (
    <div className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-card border border-border-200 bg-surface-50 p-6 text-center tablet:p-12">
      <span className="flex size-12 items-center justify-center rounded-control bg-primary-50 text-primary-600">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20 7h-3a2 2 0 0 1-2-2V2" />
          <path d="M9 18a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7l4 4v10a2 2 0 0 1-2 2Z" />
          <path d="M3 7.6v12.8A1.6 1.6 0 0 0 4.6 22h9.8" />
        </svg>
      </span>
      <h2 className="text-2xl leading-[1.9375rem] font-semibold">No posts yet</h2>
      <p className="max-w-[32.5rem] text-base leading-[1.625rem] text-text-600">
        Fresh insights are on their way. Check back soon for practical advice and thoughtful ideas
        for your business.
      </p>
    </div>
  )
}
