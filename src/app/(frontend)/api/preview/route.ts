import { cookies, draftMode } from 'next/headers'
import { notFound, redirect, unstable_rethrow } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { NotFound, getPayload } from 'payload'

import { getEnv } from '@/lib/env'
import { publicPath } from '@/lib/home'
import {
  PREVIEW_COOKIE,
  SIGN_IN_PATH,
  formatPreviewItem,
  previewItemSchema,
  type PreviewItem,
} from '@/lib/preview-item'
import config from '@/payload.config'

// Public address of the item. It is built from the saved slug, never from the request.
const publicPathOf = (collection: PreviewItem['collection'], slug: string) =>
  collection === 'posts' ? `/blog/${slug}` : publicPath(slug)

// Opens the public page of a draft for a signed-in administrator (CMS-F10-S01). Without a session
// it sends the visitor to Sign In and back here afterwards (R4, S03). Drafts stay private: nothing
// is shown by this route itself, it only turns Draft Mode on and redirects. An unexpected error
// answers with a short message and never shows a stack trace (S06-AC04): the server log has the
// name of the error only, because its message may carry values from the database.
export async function GET(request: NextRequest) {
  const parsed = previewItemSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) return new Response('Invalid preview request', { status: 400 })
  const item = parsed.data

  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: request.headers })
    if (!user) {
      const back = `${request.nextUrl.pathname}${request.nextUrl.search}`
      redirect(`${SIGN_IN_PATH}?redirect=${encodeURIComponent(back)}`)
    }

    const { slug } = await payload.findByID({
      collection: item.collection,
      id: Number(item.id),
      draft: true,
      depth: 0,
      select: { slug: true },
      user,
      overrideAccess: false,
    })

    ;(await draftMode()).enable()
    ;(await cookies()).set(PREVIEW_COOKIE, formatPreviewItem(item), {
      httpOnly: true,
      sameSite: 'lax',
      secure: getEnv().APP_ENV !== 'local',
      path: '/',
    })
    redirect(publicPathOf(item.collection, slug))
  } catch (error) {
    // redirect() and notFound() work by throwing. They are not errors.
    unstable_rethrow(error)
    // A deleted item shows the not-found page (CMS-F10-S06-AC02).
    if (error instanceof NotFound) notFound()
    console.error(`[preview] failed: ${error instanceof Error ? error.name : 'unknown error'}`)
    return new Response('The preview is not available. Please try again.', { status: 500 })
  }
}
