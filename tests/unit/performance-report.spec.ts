import { describe, expect, it } from 'vitest'

import {
  missedTargets,
  reportTable,
  routesToMeasure,
  toMeasurement,
  type LighthouseResult,
} from '../../scripts/performance-report'

const result = (lcp: number, cls: number, tbt = 120): LighthouseResult => ({
  audits: {
    'largest-contentful-paint': { numericValue: lcp },
    'cumulative-layout-shift': { numericValue: cls },
    'total-blocking-time': { numericValue: tbt },
  },
})

describe('measurement', () => {
  it('should read LCP, CLS and TBT from a Lighthouse result', () => {
    expect(toMeasurement('/', 'mobile', result(2100, 0.02, 80))).toEqual({
      route: '/',
      formFactor: 'mobile',
      lcpMs: 2100,
      cls: 0.02,
      tbtMs: 80,
    })
  })

  it('should fail when the result has no LCP', () => {
    expect(() => toMeasurement('/', 'mobile', { audits: {} })).toThrow(
      'no largest-contentful-paint',
    )
  })

  it.each([
    [2500, 0.1, []],
    [2501, 0.05, ['LCP']],
    [1000, 0.11, ['CLS']],
    [3000, 0.2, ['LCP', 'CLS']],
  ])('should name the missed targets for LCP %d ms and CLS %d', (lcp, cls, expected) => {
    expect(missedTargets(toMeasurement('/', 'mobile', result(lcp, cls)))).toEqual(expected)
  })
})

describe('routes to measure', () => {
  const sitemap = `<urlset>
    <url><loc>https://staging.example.com/about</loc></url>
    <url><loc>https://staging.example.com/blog/first-post</loc></url>
    <url><loc>https://staging.example.com/blog/second-post</loc></url>
  </urlset>`

  it('should list Home, Services, the Blog list, one post and Contact', () => {
    expect(routesToMeasure(sitemap)).toEqual([
      '/',
      '/services',
      '/blog',
      '/blog/first-post',
      '/contact',
    ])
  })

  it('should add the heaviest page and not repeat a route', () => {
    expect(routesToMeasure(sitemap, ['/landing', '/contact'])).toContain('/landing')
    expect(
      routesToMeasure(sitemap, ['/contact']).filter((route) => route === '/contact'),
    ).toHaveLength(1)
  })

  it('should still list the fixed routes when the sitemap has no post', () => {
    expect(routesToMeasure('')).toEqual(['/', '/services', '/blog', '/contact'])
  })
})

describe('report table', () => {
  it('should write the date, the route and the metric values of each row', () => {
    const table = reportTable('2026-12-01', [
      toMeasurement('/', 'mobile', result(2100, 0.02, 80)),
      toMeasurement('/blog', 'desktop', result(3100, 0.12, 400)),
    ])

    expect(table).toContain('| 2026-12-01 | / | mobile | 2.10 s | 0.020 | 80 ms | none |')
    expect(table).toContain('| 2026-12-01 | /blog | desktop | 3.10 s | 0.120 | 400 ms | LCP, CLS |')
  })
})
