import { Box3, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { SIGIL_LETTERS, SIGIL_PATH, sigilSvgPath } from '../../src/flight/sigilData'
import { makeFacet, makeSigil } from '../../src/flight/scene/sigil'

describe('sigil', () => {
  it('has a cross outline of at least 12 points within ±2', () => {
    expect(SIGIL_PATH.length).toBeGreaterThanOrEqual(12)
    for (const [x, y] of SIGIL_PATH) { expect(Math.abs(x)).toBeLessThanOrEqual(2); expect(Math.abs(y)).toBeLessThanOrEqual(2) }
  })
  it('places R, O, J, X one per quadrant', () => {
    const mid = (k: 'R' | 'O' | 'J' | 'X') => SIGIL_LETTERS[k].reduce((m, [x, y]) => [m[0] + x / SIGIL_LETTERS[k].length, m[1] + y / SIGIL_LETTERS[k].length], [0, 0])
    expect(mid('R')[0]).toBeLessThan(0); expect(mid('R')[1]).toBeGreaterThan(0)
    expect(mid('O')[0]).toBeGreaterThan(0); expect(mid('O')[1]).toBeGreaterThan(0)
    expect(mid('J')[0]).toBeLessThan(0); expect(mid('J')[1]).toBeLessThan(0)
    expect(mid('X')[0]).toBeGreaterThan(0); expect(mid('X')[1]).toBeLessThan(0)
  })
  it('has 40 to 400 triangles in total', () => {
    const tris = makeSigil().reduce((n, g) => n + g.attributes.position.count / 3, 0)
    expect(tris).toBeGreaterThanOrEqual(40); expect(tris).toBeLessThanOrEqual(400)
  })
  it('is centred on the origin', () => {
    const box = new Box3()
    for (const g of makeSigil()) { g.computeBoundingBox(); box.union(g.boundingBox!) }
    const c = box.getCenter(new Vector3())
    expect(Math.abs(c.x)).toBeLessThan(0.1); expect(Math.abs(c.y)).toBeLessThan(0.1); expect(Math.abs(c.z)).toBeLessThan(0.1)
  })
  it('makes a non-indexed facet', () => {
    const f = makeFacet()
    expect(f.index).toBeNull()
    expect(f.attributes.position.count % 3).toBe(0)
  })
  it('traces the cross then four letters as SVG, y flipped so R is top-left', () => {
    const d = sigilSvgPath()
    expect(d.match(/M/g)).toHaveLength(5)
    const [x, y] = d.split('M')[2].trim().split(/[ L]+/).map(Number)
    expect(x).toBeLessThan(0); expect(y).toBeLessThan(0)
  })
})
