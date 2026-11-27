// Mobile Lighthouse against the production preview: median LCP of 3 runs < 2500 ms, accessibility >= 95.
// Usage: npm run build && npm run preview, then npm run lighthouse [url]. Exits 1 when a threshold fails.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const url = process.argv[2] ?? 'http://localhost:4173/'
const RUNS = 3
const lcps = []
const a11y = []
const tbts = []
const dir = mkdtempSync(join(tmpdir(), 'lh-'))

for (let i = 0; i < RUNS; i++) {
  const out = join(dir, `run${i}.json`)
  const r = spawnSync(
    'npx',
    ['lighthouse', url, '--only-categories=performance,accessibility', '--form-factor=mobile', '--quiet',
      '--output=json', `--output-path=${out}`, '--chrome-flags=--headless=new --no-sandbox'],
    { stdio: 'inherit', shell: true },
  )
  if (r.status !== 0) { console.error('lighthouse failed to run'); process.exit(1) }
  const lhr = JSON.parse(readFileSync(out, 'utf8'))
  lcps.push(lhr.audits['largest-contentful-paint'].numericValue)
  tbts.push(lhr.audits['total-blocking-time'].numericValue)
  a11y.push(lhr.categories.accessibility.score * 100)
}

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]
const lcp = median(lcps)
const acc = Math.min(...a11y)
console.log(`LCP runs ms: ${lcps.map(Math.round)}  median ${Math.round(lcp)}`)
console.log(`TBT runs ms: ${tbts.map(Math.round)}`)
console.log(`Accessibility: ${a11y}  min ${acc}`)
const ok = lcp < 2500 && acc >= 95
console.log(ok ? 'PASS' : 'FAIL (need LCP < 2500 ms and accessibility >= 95)')
process.exit(ok ? 0 : 1)
