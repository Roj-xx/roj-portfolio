import { describe, expect, it } from 'vitest'
import { makeParts } from '../../src/flight/scene/forms'
import { xpFill } from '../../src/flight/formMorph'
import { buildSegments, holdStart, mapScroll, stepY } from '../../src/flight/scrollMap'

describe('xpFill', () => {
  const segs = buildSegments([1, 4, 6, 2, 1])
  it('is 0 before Experience, the hold h at Experience, 1 past it', () => {
    for (const y of [0, holdStart(segs, 2), stepY(segs, 3, 0) * 0.99]) expect(xpFill(mapScroll(segs, y))).toBe(0)
    const m = mapScroll(segs, stepY(segs, 3, 2.5))
    expect(m.seg.kind).toBe('hold'); expect(m.c).toBe(3)
    expect(xpFill(m)).toBeCloseTo(Math.min(1, (m.h * m.seg.steps) / (m.seg.steps - 1))); expect(m.h).toBeGreaterThan(0.2)
    // Full as the last card lights, not at the end of the hold.
    const last = mapScroll(segs, stepY(segs, 3, m.seg.steps - 1) + 0.0005)
    expect(xpFill(last)).toBe(1); expect(last.h).toBeLessThan(1)
    for (const y of [holdStart(segs, 4) - 0.001, holdStart(segs, 4), 1]) expect(xpFill(mapScroll(segs, y))).toBe(1)
  })
  it('stays full at the very start of the flight on to Honours', () => {
    const end = segs.find((g) => g.kind === 'hold' && g.stop === 3)!
    const total = segs[segs.length - 1].from + segs[segs.length - 1].len
    expect(xpFill(mapScroll(segs, (end.from + end.len) / total))).toBe(1)
  })
})

describe('Core parts', () => {
  it('makes the 24 sigil parts, each centred, non-empty, with normals', () => {
    const parts = makeParts()
    expect(parts).toHaveLength(24)
    parts.forEach((g) => {
      expect(g.attributes.position.count).toBeGreaterThan(0)
      expect(g.attributes.normal.count).toBe(g.attributes.position.count)
      g.computeBoundingBox()
      const b = g.boundingBox!
      expect(Math.abs(b.min.x + b.max.x) + Math.abs(b.min.y + b.max.y)).toBeLessThan(1e-6)
    })
  })
})
