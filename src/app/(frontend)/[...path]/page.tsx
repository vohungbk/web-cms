import { notFound } from 'next/navigation'

// An address with several segments that no route knows, such as /a/b, is not found inside the site
// layout too. Without this page Next would show its own 404 without the header and the footer,
// because the site and the admin have separate root layouts (PUB-F11-S01-AC01, AC02).
export default function UnknownAddress(): never {
  notFound()
}
