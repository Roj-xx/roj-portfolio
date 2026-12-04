import { describe, expect, it } from 'vitest'
import { FORM_OF, makeForms } from '../../src/flight/scene/forms'

const depth = (g: { boundingBox: { min: { z: number }; max: { z: number } } | null; computeBoundingBox(): void }) => {
  g.computeBoundingBox()
  return g.boundingBox!.max.z - g.boundingBox!.min.z
}

describe('Core forms (sigil stages)', () => {
  it('has one form per stop, each in 0..3', () => {
    expect(FORM_OF).toHaveLength(5)
    FORM_OF.forEach((f) => { expect(f).toBeGreaterThanOrEqual(0); expect(f).toBeLessThanOrEqual(3) })
  })
  it('makes four shapes with four edge sets, all non-empty triangle soups', () => {
    const f = makeForms()
    expect(f.geos).toHaveLength(4)
    expect(f.edges).toHaveLength(4)
    f.geos.forEach((g) => { expect(g.attributes.position.count).toBeGreaterThan(0); expect(g.attributes.position.count % 3).toBe(0) })
  })
  it('gets deeper stage by stage', () => {
    const d = makeForms().geos.map(depth)
    for (let i = 1; i < 4; i++) expect(d[i]).toBeGreaterThan(d[i - 1])
  })
})
