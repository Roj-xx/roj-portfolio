import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Runs after `vite build` (npm run test:bundle). The entry is whatever index.html loads,
// not an index-*.js glob: shared package chunks can also be named index-*.js.
const html = readFileSync('dist/index.html', 'utf8')
const entry = html.match(/<script type="module"[^>]*src="\/(assets\/[^"]+\.js)"/)![1]
const chunks = readdirSync('dist/assets').filter((f) => f.endsWith('.js'))
const read = (f: string) => readFileSync(`dist/assets/${f}`, 'utf8')

describe('bundle split', () => {
  it('entry chunk is index-*.js and has no three.js renderer', () => {
    expect(entry).toMatch(/^assets\/index-.*\.js$/)
    expect(readFileSync(`dist/${entry}`, 'utf8')).not.toContain('WebGLRenderer')
  })
  it('three.js is in a lazy chunk instead', () => {
    expect(chunks.filter((f) => `assets/${f}` !== entry).some((f) => read(f).includes('WebGLRenderer'))).toBe(true)
  })
})
