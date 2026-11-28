// Mobile Lighthouse against the production preview: median LCP of 3 runs < 2500 ms, accessibility >= 95.
// CLS < 0.1 is gated; TBT is reported. Usage: npm run build:dev && npm run preview, then npm run lighthouse [url].
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const url = process.argv[2] ?? 'http://localhost:4173/'
try {
  await fetch(url)
} catch {
  console.error(`Nothing is serving ${url}. Run "npm run build:dev" then start "npm run preview" first.`)
  process.exit(1)
}

const RUNS = 3
const m = { lcp: [], cls: [], tbt: [], a11y: [] }
const dir = mkdtempSync(join(tmpdir(), 'lh-'))
const bin = join('node_modules', 'lighthouse', 'cli', 'index.js')

for (let i = 0; i < RUNS; i++) {
  const out = join(dir, `run${i}.json`)
  const r = spawnSync(
    process.execPath,
    [bin, url, '--only-categories=performance,accessibility', '--form-factor=mobile', '--quiet',
      '--output=json', `--output-path=${out}`, '--chrome-flags=--headless=new --no-sandbox'],
    { stdio: 'inherit' },
  )
  if (r.status !== 0) { console.error('lighthouse failed to run'); process.exit(1) }
  const { audits, categories } = JSON.parse(readFileSync(out, 'utf8'))
  m.lcp.push(audits['largest-contentful-paint'].numericValue)
  m.cls.push(audits['cumulative-layout-shift'].numericValue)
  m.tbt.push(audits['total-blocking-time'].numericValue)
  m.a11y.push(categories.accessibility.score * 100)
}

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]
const lcp = median(m.lcp)
const acc = Math.min(...m.a11y)
console.log(`LCP runs ms: ${m.lcp.map(Math.round)}  median ${Math.round(lcp)}`)
console.log(`CLS runs: ${m.cls.map((x) => x.toFixed(3))}  median ${median(m.cls).toFixed(3)}`)
console.log(`TBT runs ms: ${m.tbt.map(Math.round)}  median ${Math.round(median(m.tbt))}`)
console.log(`Accessibility: ${m.a11y}  min ${acc}`)
const cls = median(m.cls)
const ok = lcp < 2500 && acc >= 95 && cls < 0.1
console.log(ok ? 'PASS' : 'FAIL (need LCP < 2500 ms, CLS < 0.1, accessibility >= 95)')
process.exit(ok ? 0 : 1)
