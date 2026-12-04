import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { CAM_GAP, LAST, PORTRAIT_CORE, STOPS, coreFit, coreSpot, heroFit, inkDraw, local, panelSpot, pathAt, routePoints, stopForProgress, targetC } from '../../src/flight/route'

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
    expect(targetC(0)).toBe(0); expect(targetC(1)).toBe(LAST); expect(targetC(0.4)).toBeCloseTo(2)
    const xs = Array.from({ length: 101 }, (_, k) => targetC(k / 100))
    xs.forEach((x, k) => k && expect(x).toBeGreaterThanOrEqual(xs[k - 1]))
  })
  it('warp-in segment starts 70 units behind the hero', () => {
    const p = new Vector3(), f = new Vector3()
    pathAt(-1, p, f)
    expect(p.distanceTo(STOPS[0].at)).toBeCloseTo(70)
  })
  it('stopForProgress rounds to nearest stop', () => {
    expect(stopForProgress(0.13)).toBe(1); expect(stopForProgress(0.09)).toBe(0)
  })
  it('portrait is a parameter', () => {
    expect(heroFit(true)).toBe(0.42); expect(heroFit(false)).toBe(1)
    expect(panelSpot(0, true).distanceTo(panelSpot(0, false))).toBeGreaterThan(0)
    expect(coreSpot(2, true).distanceTo(coreSpot(2, false))).toBeGreaterThan(0)
    expect(coreSpot(0, true).distanceTo(coreSpot(0, false))).toBe(0)
  })
  it('portrait Core: the same spot on screen at every chapter stop, shrunk by coreFit', () => {
    expect(coreFit(true)).toBe(PORTRAIT_CORE.fit); expect(coreFit(false)).toBe(1)
    for (let i = 1; i <= LAST; i++) expect(coreSpot(i, true).distanceTo(local(i, PORTRAIT_CORE.x, PORTRAIT_CORE.y, CAM_GAP + 1.5))).toBeLessThan(1e-9)
  })
  it('routePoints spans the whole route', () => {
    const pts = routePoints(50), p = new Vector3(), f = new Vector3()
    expect(pts.length).toBe(50)
    pathAt(0, p, f); expect(pts[0].distanceTo(p)).toBeLessThan(1e-6)
    pathAt(LAST, p, f); expect(pts[49].distanceTo(p)).toBeLessThan(1e-6)
  })
  it('inkDraw is a pure, monotonic function of c (scroll-back retracts)', () => {
    expect(inkDraw(-1, 100)).toBe(0); expect(inkDraw(0, 100)).toBe(0)
    expect(inkDraw(LAST, 100)).toBe(100); expect(inkDraw(LAST + 1, 100)).toBe(100)
    const xs = Array.from({ length: 40 }, (_, k) => -1 + (k / 39) * (LAST + 2))
    const ys = xs.map((c) => inkDraw(c, 100))
    ys.forEach((y, k) => { if (k) expect(y).toBeGreaterThanOrEqual(ys[k - 1]); expect(inkDraw(xs[k], 100)).toBe(y) })
  })
})
