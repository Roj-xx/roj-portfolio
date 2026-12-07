import { afterEach, describe, expect, it, vi } from 'vitest'
import { reducedMotion } from '../../src/flight/reveal'

describe('reveal helpers', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('reducedMotion reads the media query', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }))
    expect(reducedMotion()).toBe(true)
  })
})
