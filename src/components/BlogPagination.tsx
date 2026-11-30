import Link from 'next/link'
import type { ReactNode } from 'react'

import { blogPageHref } from '@/lib/blog-page'

// Numbered pagination of the Figma Blog frames (PUB-F04-S03). Previous, the page numbers and Next
// sit in one row from 640 px (4 px apart) and stack below that (8 px apart), 48 px high each.
// Previous on the first page and Next on the last page stay in place as grey text and are not
// links, so no control is left to use (AC05). With one page there is nothing to browse, so the
// whole control is left out.
const STEP =
  'inline-flex h-12 items-center gap-1 rounded-control px-2 text-sm leading-5 font-medium'
const PAGE =
  'inline-flex h-12 w-10 items-center justify-center rounded-control text-base leading-6 font-semibold'

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={direction === 'left' ? 'M10 3.5 5.5 8l4.5 4.5' : 'M6 3.5 10.5 8 6 12.5'} />
    </svg>
  )
}

function Step({
  href,
  rel,
  children,
}: {
  href: string | null
  rel: 'prev' | 'next'
  children: ReactNode
}) {
  return href ? (
    <Link href={href} rel={rel} className={`${STEP} text-primary-600 hover:underline`}>
      {children}
    </Link>
  ) : (
    <span aria-disabled="true" className={`${STEP} text-text-400`}>
      {children}
    </span>
  )
}

// `hrefFor` gives the address of a page. It defaults to the Blog, and the project list passes its own.
export function BlogPagination({
  page,
  totalPages,
  hrefFor = blogPageHref,
}: {
  page: number
  totalPages: number
  hrefFor?: (page: number) => string
}) {
  if (totalPages <= 1) return null

  return (
    <nav aria-label="Pagination" className="flex flex-col items-center gap-3">
      <div className="flex flex-col items-center gap-2 tablet:flex-row tablet:gap-1">
        <Step href={page > 1 ? hrefFor(page - 1) : null} rel="prev">
          <Chevron direction="left" />
          Previous
        </Step>
        <ol className="flex flex-wrap justify-center gap-1">
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
            <li key={number}>
              {number === page ? (
                <span aria-current="page" className={`${PAGE} bg-primary-600 text-white`}>
                  <span className="sr-only">Page </span>
                  {number}
                </span>
              ) : (
                <Link
                  href={hrefFor(number)}
                  aria-label={`Page ${number}`}
                  className={`${PAGE} text-text-600 hover:text-primary-700`}
                >
                  {number}
                </Link>
              )}
            </li>
          ))}
        </ol>
        <Step href={page < totalPages ? hrefFor(page + 1) : null} rel="next">
          Next
          <Chevron direction="right" />
        </Step>
      </div>
      <p className="text-sm leading-[1.3125rem] text-text-600">
        Page {page} of {totalPages}
      </p>
    </nav>
  )
}
