import { Box3, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { FORM_OF, LAYOUTS, type FormId } from '../../src/flight/formLayouts'
import { blend, poseAt, scatter } from '../../src/flight/formMorph'
import { STOPS } from '../../src/flight/route'
import { makeSigil } from '../../src/flight/scene/sigil'

const IDS: FormId[] = ['whole', 'tome', 'anvil', 'xp', 'trophy', 'seal']
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

describe('form layouts', () => {
  it('every form has exactly 24 finite poses', () => {
    expect(Object.keys(LAYOUTS).sort()).toEqual([...IDS].sort())
    for (const id of IDS) {
      expect(LAYOUTS[id]).toHaveLength(24)
      LAYOUTS[id].forEach(({ p, r, s }) => [...p, ...r, ...s].forEach((v) => expect(Number.isFinite(v)).toBe(true)))
    }
  })
  it('one form per stop: hero whole, Contact seal', () => {
    expect(FORM_OF).toHaveLength(STOPS.length)
    expect(FORM_OF[0]).toBe('whole')
    expect(FORM_OF[STOPS.length - 1]).toBe('seal')
  })
  it('whole puts every part at its home in the sigil, unrotated, unit scale', () => {
    const parts = makeSigil()
    expect(parts).toHaveLength(24)
    parts.forEach((g, k) => {
      const c = new Box3().setFromBufferAttribute(g.attributes.position as never).getCenter(new Vector3())
      const w = poseAt('whole', k)
      expect(dist(w.p, [c.x, c.y, c.z])).toBeLessThan(1e-6)
      expect(w.r).toEqual([0, 0, 0])
      expect(w.s).toEqual([1, 1, 1])
    })
  })
  it('seal moves the letters off their home (a different shape)', () => {
    const moved = LAYOUTS.seal.slice(1).filter((q, k) => dist(q.p, LAYOUTS.whole[k + 1].p) > 0.2)
    expect(moved.length).toBeGreaterThan(18)
  })
})

describe('form morph', () => {
  const a = poseAt('whole', 5), b = poseAt('seal', 5)
  it('blend is a at u=0 and b at u=1, no scatter at either end', () => {
    expect(blend(a, b, 0, 2, 5)).toEqual(a)
    expect(blend(a, b, 1, 2, 5)).toEqual(b)
  })
  it('scatter peaks mid-transition', () => {
    const off = (u: number) => { const q = blend(a, a, u, 2, 5); return dist(q.p, a.p) }
    expect(off(0.5)).toBeGreaterThan(off(0.25))
    expect(off(0.5)).toBeGreaterThan(off(0.75))
    expect(off(0.5)).toBeGreaterThan(0.5)
  })
  it('scatter is deterministic per part and zero at zero amount', () => {
    expect(scatter(7, 1.5)).toEqual(scatter(7, 1.5))
    expect(scatter(7, 1.5)).not.toEqual(scatter(8, 1.5))
    expect(scatter(7, 0).map(Math.abs)).toEqual([0, 0, 0])
  })
})
