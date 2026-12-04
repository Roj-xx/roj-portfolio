import { describe, expect, it } from 'vitest'
import { makeParts } from '../../src/flight/scene/forms'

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
