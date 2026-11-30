'use client'

import Link from 'next/link'

import { STATUS_PRIMARY_BUTTON, StatusPage } from '@/components/StatusPage'

// Friendly page for an unexpected error (PUB-F11-S03, S04). It never shows the error itself: the
// message and stack stay in the server log.
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <StatusPage
      gap="gap-7"
      top={
        <div
          aria-hidden="true"
          className="flex size-20 items-center justify-center rounded-card bg-primary-50 text-primary-600"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-8"
          >
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </div>
      }
      title="Something didn’t go as planned."
      message="We’re sorry, this page couldn’t be loaded. Please try again, or head back home to keep exploring."
    >
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className={STATUS_PRIMARY_BUTTON}>
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-12 items-center rounded-control border border-primary-600 bg-white px-6 text-base leading-6 font-semibold text-primary-600 hover:bg-primary-50"
        >
          Go home
        </Link>
      </div>
    </StatusPage>
  )
}
