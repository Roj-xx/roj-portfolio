import { expect, it } from 'vitest'
import { SETTLE, buildSegments, holdStart, mapScroll, sectionVis, stepY, totalScreens } from '../../src/flight/scrollMap'

const segs = buildSegments([1, 5, 6, 2, 1])
const T = totalScreens(segs)
const hold = (k: number) => segs.find(s => s.kind === 'hold' && s.stop === k)!
const fly = (k: number) => segs.find(s => s.kind === 'fly' && s.stop === k)!
const at = (screens: number) => mapScroll(segs, screens / T)

it('orders fly and hold segments and sums their lengths', () => {
  expect(segs.map(s => s.kind + s.stop)).toEqual(['fly1', 'hold1', 'fly2', 'hold2', 'fly3', 'hold3', 'fly4', 'hold4', 'fly5', 'hold5'])
  expect(T).toBeCloseTo(5 * 1.6 + 5 * 0.5 + (1 + 5 + 6 + 2 + 1) * 0.9)
})

it('c is exactly the stop throughout a hold', () => {
  const a = holdStart(segs, 2), b = a + hold(2).len / T
  for (let i = 0; i <= 50; i++) expect(mapScroll(segs, a + (b - a) * i / 50 * 0.9999).c).toBe(2)
})

it('c is continuous and never decreases', () => {
  let prev = mapScroll(segs, 0).c
  for (let i = 1; i <= 2000; i++) {
    const c = mapScroll(segs, i / 2000).c
    expect(c).toBeGreaterThanOrEqual(prev)
    expect(c - prev).toBeLessThanOrEqual(0.05)
    prev = c
  }
})

it('the settle keeps step 0 and h 0', () => {
  const m = mapScroll(segs, holdStart(segs, 2) + (SETTLE * 0.99) / T)
  expect(m.step).toBe(0)
  expect(m.h).toBe(0)
})

it('steps advance one per STEP screens and clamp at the last', () => {
  expect(mapScroll(segs, stepY(segs, 2, 3) + 1e-6).step).toBe(3)
  expect(at(hold(2).from + hold(2).len - 1e-6).step).toBe(4)
})

it('holdStart round-trips', () => {
  for (let k = 1; k <= 5; k++) {
    const m = mapScroll(segs, holdStart(segs, k) + 1e-6)
    expect(m.stop).toBe(k)
    expect(m.seg.kind).toBe('hold')
    expect(m.h).toBe(0)
  }
  expect(holdStart(segs, 0)).toBe(0)
})

it('section visibility fades at the ends of the flights', () => {
  expect(sectionVis(at(hold(2).from + 1), 1)).toBe(1)
  expect(sectionVis(at(fly(2).from + fly(2).len * 0.5), 1)).toBe(0)
  const v = sectionVis(at(fly(2).from + fly(2).len * 0.9), 1)
  expect(v).toBeGreaterThan(0)
  expect(v).toBeLessThan(1)
  expect(sectionVis(at(hold(1).from + 0.3), 1)).toBe(0)
})

it('the first half of a flight out keeps the last step of the stop it leaves', () => {
  expect(at(fly(5).from + fly(5).len * 0.2)).toMatchObject({ stop: 4, step: 1 })
  expect(at(fly(3).from + fly(3).len * 0.2)).toMatchObject({ stop: 2, step: 4 })
  expect(at(fly(5).from + fly(5).len * 0.6)).toMatchObject({ stop: 5, step: 0 })
  expect(at(fly(1).len * 0.2)).toMatchObject({ stop: 0, step: 0 })
})

it('the first half of a flight out keeps the hold full (the last bar stays filled while it fades)', () => {
  expect(at(fly(3).from + fly(3).len * 0.25)).toMatchObject({ stop: 2, step: 4, h: 1 })
  expect(at(fly(3).from + fly(3).len * 0.75)).toMatchObject({ stop: 3, step: 0, h: 0 })
  expect(at(fly(1).len * 0.25)).toMatchObject({ stop: 0, h: 0 }) // leaving the hero: no hold
})
