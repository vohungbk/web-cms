import { draftMode, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { cache } from 'react'

import { SIGN_IN_PATH } from '@/lib/preview-item'
import config from '@/payload.config'

// True while a signed-in administrator previews a draft (CMS-F10). Pages and posts then read the last
// saved draft instead of the published copy. Visitors never have the Draft Mode cookie, so for
// them this costs nothing and the page stays static. The cookie alone is not trusted: the session
// is checked on every request, so draft content is never shown to someone who is signed out
// (R4, E1, E2). Cached per request, because the layout, the metadata and the page all ask.
export const isPreviewing = cache(async () => {
  if (!(await draftMode()).isEnabled) return false
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) redirect(SIGN_IN_PATH)
  return true
})
