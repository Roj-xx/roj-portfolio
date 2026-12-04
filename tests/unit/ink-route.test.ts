import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { navCorner } from '../../src/flight/route'
import { inkGate, segIndices, taperedTube } from '../../src/flight/scene/InkRoute'

describe('ink tube', () => {
  it('faces outward: every triangle normal points away from its ring centre', () => {
    const pts = Array.from({ length: 12 }, (_, k) => new Vector3(k, Math.sin(k * 0.4), -k * 2))
    const g = taperedTube(pts), pos = g.getAttribute('position'), idx = g.getIndex()!
    const v = (i: number) => new Vector3().fromBufferAttribute(pos, i)
    for (let f = 0; f < idx.count; f += 3) {
      const a = v(idx.getX(f)), b = v(idx.getX(f + 1)), c = v(idx.getX(f + 2))
      const n = new Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a))
      const centre = pts[Math.floor(idx.getX(f) / 6)]
      expect(n.dot(a.clone().sub(centre))).toBeGreaterThan(0)
    }
  })
  it('segIndices counts whole segments only', () => {
    expect(segIndices(0, 6)).toBe(0); expect(segIndices(1, 6)).toBe(0); expect(segIndices(3, 6)).toBe(72)
  })
})

describe('ink gate', () => {
  it('is hidden until the first input, then grows over 900 ms', () => {
    expect(inkGate(-1, 5000, false)).toBe(0)
    expect(inkGate(1000, 1450, false)).toBeCloseTo(0.5)
    expect(inkGate(1000, 3000, false)).toBe(1)
  })
  it('is instant under reduced motion once input arrives, still hidden before', () => {
    expect(inkGate(1000, 1000, true)).toBe(1)
    expect(inkGate(-1, 1000, true)).toBe(0)
  })
})

describe('nav corners', () => {
  it('puts the four markers in four distinct screen corners', () => {
    expect(new Set([0, 1, 2, 3].map((k) => navCorner(k).join())).size).toBe(4)
    expect(navCorner(0)).toEqual([-1, 1]); expect(navCorner(2)).toEqual([1, -1])
  })
})
