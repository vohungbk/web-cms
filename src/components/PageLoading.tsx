// Placeholder shown while the blocks of a page load (PUB-F08-S14-AC02). It sits inside a Suspense
// boundary around the blocks, not in a loading.tsx: a route-level loading file sends the status
// before the page is found, so a draft or unknown page would answer 200 instead of 404.
export function PageLoading() {
  return (
    <div role="status" aria-busy="true" className="mt-8 flex flex-col gap-4">
      <span className="sr-only">Loading</span>
      <div className="h-4 w-full animate-pulse rounded-control bg-border-200" />
      <div className="h-4 w-5/6 animate-pulse rounded-control bg-border-200" />
      <div className="h-4 w-4/6 animate-pulse rounded-control bg-border-200" />
    </div>
  )
}
