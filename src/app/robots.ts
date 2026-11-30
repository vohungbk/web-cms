import type { MetadataRoute } from 'next'

import { getEnv } from '@/lib/env'

// Only production is crawled (PUB-F09-S09-AC04). "/admin$" blocks the sign-in address without
// blocking a public page such as /admin-services. The API is not disallowed, because images are
// served from /api/media/file. Without SERVER_URL the Sitemap line is left out: a failing
// robots.txt would block all crawling.
export default function robots(): MetadataRoute.Robots {
  const { APP_ENV, SERVER_URL } = getEnv()
  const rules =
    APP_ENV === 'production'
      ? { userAgent: '*', allow: '/', disallow: ['/admin/', '/admin$'] }
      : { userAgent: '*', disallow: '/' }
  return { rules, sitemap: SERVER_URL ? `${SERVER_URL}/sitemap.xml` : undefined }
}
