'use client'

import Link from 'next/link'

// Friendly page for an unexpected error (PUB-F08-S14-AC03). It never shows the error itself: the
// message and stack stay in the server log.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex max-w-site flex-col items-start gap-4 px-4 py-12 tablet:px-6 desktop:px-8">
      <h1 className="text-[2rem] leading-tight font-bold tablet:text-[2.75rem]">
        Something went wrong
      </h1>
      <p className="text-lg text-text-600">
        We could not show this page. Please try again, or go back to the home page.
      </p>
      <div className="flex gap-4">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex min-h-11 items-center rounded-control bg-primary-600 px-6 font-semibold text-white hover:bg-primary-700"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center px-2 font-semibold text-primary-600 hover:underline"
        >
          Go to home page
        </Link>
      </div>
    </main>
  )
}
