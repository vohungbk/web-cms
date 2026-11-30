import Link from 'next/link'

import { STATUS_PRIMARY_BUTTON, StatusPage } from '@/components/StatusPage'

// Not found page inside the site layout, so the header, the footer and the menu stay (PUB-F11-S01).
// The status is 404 because every route checks for the content before it streams anything.
export default function NotFound() {
  return (
    <StatusPage
      top={
        <p
          aria-hidden="true"
          className="text-[7rem] leading-none font-bold tracking-[-0.05em] text-primary-600"
        >
          404
        </p>
      }
      title="A little off the beaten path."
      message="We can’t find the page you’re looking for. It may have moved, or the link might be out of date."
    >
      <Link href="/" className={STATUS_PRIMARY_BUTTON}>
        Go home
      </Link>
      <p className="text-sm leading-[1.3125rem] text-text-600">
        Or use the navigation above to find your way.
      </p>
    </StatusPage>
  )
}
