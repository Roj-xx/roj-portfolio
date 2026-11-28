import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { LAST, STOPS, coreSpot, heroFit, panelSpot, pathAt, stopForProgress, targetC } from '../../src/flight/route'

describe('route', () => {
  it('path passes through every stop facing its heading', () => {
    STOPS.forEach((s, i) => {
      const p = new Vector3(), f = new Vector3()
      pathAt(i, p, f)
      expect(p.distanceTo(s.at)).toBeLessThan(1e-6)
      expect(f.dot(s.dir)).toBeGreaterThan(0.999)
    })
  })
  it('targetC eases: equal to stop index at stop progress, monotonic between', () => {
    expect(targetC(0)).toBe(0); expect(targetC(1)).toBe(LAST); expect(targetC(0.5)).toBeCloseTo(2)
    const xs = Array.from({ length: 101 }, (_, k) => targetC(k / 100))
    xs.forEach((x, k) => k && expect(x).toBeGreaterThanOrEqual(xs[k - 1]))
  })
  it('warp-in segment starts 70 units behind the hero', () => {
    const p = new Vector3(), f = new Vector3()
    pathAt(-1, p, f)
    expect(p.distanceTo(STOPS[0].at)).toBeCloseTo(70)
  })
  it('stopForProgress rounds to nearest stop', () => {
    expect(stopForProgress(0.13)).toBe(1); expect(stopForProgress(0.1)).toBe(0)
  })
  it('portrait is a parameter', () => {
    expect(heroFit(true)).toBe(0.42); expect(heroFit(false)).toBe(1)
    expect(panelSpot(0, true).distanceTo(panelSpot(0, false))).toBeGreaterThan(0)
    expect(coreSpot(2, true).distanceTo(coreSpot(2, false))).toBeGreaterThan(0)
    expect(coreSpot(0, true).distanceTo(coreSpot(0, false))).toBe(0)
  })
})
