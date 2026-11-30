import { beforeEach, describe, expect, it, vi } from 'vitest'

const getEnv = vi.hoisted(() => vi.fn())
vi.mock('@/lib/env', () => ({ getEnv }))
// seo.ts reads Site Settings, which loads the Payload config. Neither is used here.
vi.mock('@/lib/site-settings', () => ({ getSiteSettings: vi.fn() }))

import robots from '@/app/robots'
import { robotsMeta } from '@/lib/seo'

beforeEach(() =>
  getEnv
    .mockReset()
    .mockReturnValue({ APP_ENV: 'production', SERVER_URL: 'https://cms.example.com' }),
)

describe('robots file (PUB-F09-S09)', () => {
  it('should allow crawling and give the sitemap location in production (AC01, AC02)', () => {
    expect(robots()).toMatchObject({
      rules: { userAgent: '*', allow: '/' },
      sitemap: 'https://cms.example.com/sitemap.xml',
    })
  })

  it('should disallow the admin path in production (AC03)', () => {
    expect(robots().rules).toMatchObject({ disallow: ['/admin/', '/admin$'] })
  })

  it.each(['staging', 'local'])('should disallow all crawling in %s (AC04)', (appEnv) => {
    getEnv.mockReturnValue({ APP_ENV: appEnv, SERVER_URL: 'https://staging.example.com' })

    expect(robots().rules).toEqual({ userAgent: '*', disallow: '/' })
  })

  it('should leave the sitemap line out when the site address is not set', () => {
    getEnv.mockReturnValue({ APP_ENV: 'production' })

    expect(robots().sitemap).toBeUndefined()
  })
})

describe('indexing directive (PUB-F09-S09-AC04, CMS-F10 R5)', () => {
  it.each(['staging', 'local'] as const)('should send noindex in %s', (appEnv) => {
    expect(robotsMeta(appEnv, false)).toEqual({ index: false, follow: false })
  })

  it('should send noindex for a draft preview in production', () => {
    expect(robotsMeta('production', true)).toEqual({ index: false, follow: false })
  })

  it('should send no directive for a live page in production', () => {
    expect(robotsMeta('production', false)).toBeUndefined()
  })
})
