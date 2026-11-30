import { execFile } from 'node:child_process'
import { parseArgs, promisify } from 'node:util'

import {
  LIGHTHOUSE_VERSION,
  reportTable,
  routesToMeasure,
  toMeasurement,
  type FormFactor,
  type LighthouseResult,
  type Measurement,
} from './performance-report'

// Measures the representative routes of a deployed site with Lighthouse, on mobile and desktop
// (PUB-F12-S08). Usage: pnpm measure:performance --url https://staging.example.com [--route /about]
// It uses the Chrome that is installed on this computer. Read docs/performance.md before you
// write the result down.
const run = promisify(execFile)

const { values } = parseArgs({
  options: { url: { type: 'string' }, route: { type: 'string', multiple: true } },
})

async function measure(base: URL, route: string, formFactor: FormFactor): Promise<Measurement> {
  const args = [
    'dlx',
    `lighthouse@${LIGHTHOUSE_VERSION}`,
    new URL(route, base).href,
    '--output=json',
    '--output-path=stdout',
    '--quiet',
    '--only-categories=performance',
    '--chrome-flags=--headless=new',
    ...(formFactor === 'desktop' ? ['--preset=desktop'] : []),
  ]
  const { stdout } = await run('pnpm', args, { maxBuffer: 100 * 1024 * 1024 })
  return toMeasurement(route, formFactor, JSON.parse(stdout) as LighthouseResult)
}

async function main() {
  if (!values.url) throw new Error('Pass the site address: --url https://staging.example.com')
  const base = new URL(values.url)

  const sitemap = await fetch(new URL('/sitemap.xml', base))
  const routes = routesToMeasure(sitemap.ok ? await sitemap.text() : '', values.route)

  const measurements: Measurement[] = []
  for (const route of routes) {
    for (const formFactor of ['mobile', 'desktop'] as const) {
      measurements.push(await measure(base, route, formFactor))
    }
  }
  console.log(reportTable(new Date().toISOString().slice(0, 10), measurements))
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
