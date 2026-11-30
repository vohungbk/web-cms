// Pure helpers of the performance measurement. The run itself is in measure-performance.ts.
export const LIGHTHOUSE_VERSION = '13.6.0'

// Goals, not guarantees.
const TARGETS = { lcpMs: 2500, cls: 0.1 }

export type FormFactor = 'mobile' | 'desktop'

// The part of a Lighthouse result that the report reads.
export type LighthouseResult = { audits: Record<string, { numericValue?: number } | undefined> }

export type Measurement = {
  route: string
  formFactor: FormFactor
  lcpMs: number
  cls: number
  tbtMs: number
}

export function toMeasurement(
  route: string,
  formFactor: FormFactor,
  result: LighthouseResult,
): Measurement {
  const value = (id: string) => {
    const numeric = result.audits[id]?.numericValue
    if (typeof numeric !== 'number') throw new Error(`Lighthouse result has no ${id}`)
    return numeric
  }
  return {
    route,
    formFactor,
    lcpMs: value('largest-contentful-paint'),
    cls: value('cumulative-layout-shift'),
    tbtMs: value('total-blocking-time'),
  }
}

export function missedTargets({ lcpMs, cls }: Measurement): string[] {
  const missed: string[] = []
  if (lcpMs > TARGETS.lcpMs) missed.push('LCP')
  if (cls > TARGETS.cls) missed.push('CLS')
  return missed
}

// The fixed routes, one Blog detail page from the sitemap, and the routes the person adds.
export function routesToMeasure(sitemapXml: string, extra: string[] = []): string[] {
  const post = sitemapXml.match(/<loc>[^<]*?(\/blog\/[^</]+)<\/loc>/)?.[1]
  return [...new Set(['/', '/services', '/blog', ...(post ? [post] : []), '/contact', ...extra])]
}

const seconds = (ms: number) => (ms / 1000).toFixed(2)

// One row per route and device. TBT stands in for INP, which only real visitors can measure.
export function reportTable(date: string, measurements: Measurement[]): string {
  const rows = measurements.map((m) => {
    const missed = missedTargets(m)
    return `| ${date} | ${m.route} | ${m.formFactor} | ${seconds(m.lcpMs)} s | ${m.cls.toFixed(3)} | ${Math.round(m.tbtMs)} ms | ${missed.length ? missed.join(', ') : 'none'} |`
  })
  return [
    '| Date | Route | Device | LCP | CLS | TBT | Missed target |',
    '| ---- | ----- | ------ | --- | --- | --- | ------------- |',
    ...rows,
  ].join('\n')
}
