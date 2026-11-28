import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Runs after `vite build` (npm run test:bundle). The entry is whatever index.html loads,
// not an index-*.js glob: shared package chunks can also be named index-*.js.
const html = readFileSync('dist/index.html', 'utf8')
const entry = html.match(/<script type="module"[^>]*src="\/assets\/([^"]+\.js)"/)![1]
const chunks = readdirSync('dist/assets').filter((f) => f.endsWith('.js'))
const read = (f: string) => readFileSync(`dist/assets/${f}`, 'utf8')
/** A chunk plus every chunk it pulls in with static imports (dynamic `import()` is lazy, so not followed). */
const staticClosure = (f: string, seen = new Set<string>()): Set<string> => {
  if (seen.has(f)) return seen
  seen.add(f)
  for (const [, dep] of read(f).matchAll(/(?:from|import)\s*["'`]\.\/([^"'`]+\.js)["'`]/g)) staticClosure(dep, seen)
  return seen
}
const hasRenderer = (f: string) => read(f).includes('WebGLRenderer')

describe('bundle split', () => {
  it('entry chunk is index-*.js and nothing it loads up front has a three.js renderer', () => {
    expect(entry).toMatch(/^index-.*\.js$/)
    expect([...staticClosure(entry)].filter(hasRenderer)).toEqual([])
  })
  it('three.js is in a lazy chunk instead', () => {
    expect(chunks.filter((f) => f !== entry).some(hasRenderer)).toBe(true)
  })
  it('the FlightScene chunk is lazy and brings the WebGL renderer with it', () => {
    const scene = chunks.filter((f) => read(f).includes('flight-canvas')) // className unique to FlightScene's Canvas
    expect(scene).toHaveLength(1)
    expect(scene[0]).toMatch(/^FlightScene-/)
    expect(staticClosure(entry).has(scene[0])).toBe(false)
    expect([...staticClosure(scene[0])].some(hasRenderer)).toBe(true)
  })
})
