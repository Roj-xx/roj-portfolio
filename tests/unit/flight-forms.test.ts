import { IcosahedronGeometry } from 'three'
import { describe, expect, it } from 'vitest'
import { FORM_OF, makeForms } from '../../src/flight/scene/forms'

const key = (a: ArrayLike<number>, i: number) => [0, 1, 2].map((j) => a[i * 3 + j].toFixed(3)).join(',')

describe('Core forms', () => {
  it('has one form per stop', () => {
    expect(FORM_OF.length).toBe(5)
    expect(Math.max(...FORM_OF)).toBe(3)
  })
  it('makes four shapes with four edge sets', () => {
    const f = makeForms()
    expect(f.geos).toHaveLength(4)
    expect(f.edges).toHaveLength(4)
  })
  it('rock is closed: a repeated vertex is displaced identically, and it is displaced', () => {
    const rock = makeForms().geos[0].attributes.position.array
    const orig = new IcosahedronGeometry(1.25, 1).attributes.position.array
    const seen = new Map<string, string>()
    let moved = 0
    for (let i = 0; i < orig.length / 3; i++) {
      const o = key(orig, i), d = key(rock, i)
      expect(seen.get(o) ?? d).toBe(d)
      seen.set(o, d)
      if (o !== d) moved++
    }
    expect(seen.size).toBeLessThan(orig.length / 3) // positions do repeat
    expect(moved).toBeGreaterThan(0)
  })
})
