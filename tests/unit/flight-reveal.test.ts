import { afterEach, describe, expect, it, vi } from 'vitest'
import { panelReveal, reducedMotion, windowT } from '../../src/flight/reveal'
import { CAM_GAP } from '../../src/flight/route'

describe('reveal helpers', () => {
  it('windowT clamps and handles a degenerate window', () => {
    expect(windowT(5, 0, 10)).toBe(0.5)
    expect(windowT(-1, 0, 10)).toBe(0)
    expect(windowT(11, 0, 10)).toBe(1)
    expect(windowT(3, 5, 5)).toBe(0)
    expect(windowT(5, 5, 5)).toBe(1)
  })
  it('panelReveal is 0 far, 1 parked, monotonic (same pure function scrolling back)', () => {
    expect(panelReveal(30, CAM_GAP)).toBe(0)
    expect(panelReveal(CAM_GAP, CAM_GAP)).toBe(1)
    let prev = 2
    for (let dz = 0; dz <= 40; dz++) { const r = panelReveal(dz, CAM_GAP); expect(r).toBeLessThanOrEqual(prev); prev = r }
  })
  afterEach(() => vi.unstubAllGlobals())
  it('reducedMotion reads the media query', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }))
    expect(reducedMotion()).toBe(true)
  })
})
