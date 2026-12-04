import { Box3, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { ANVIL_FLOOR, FORM_OF, LAYOUTS, type FormId } from '../../src/flight/formLayouts'
import { blend, blendInto, newPose, poseAt, scatter } from '../../src/flight/formMorph'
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

  // Every stop's Core spot was laid out around the whole mark: no form may outgrow its footprint on screen, and depth stays within what the sway can swing into view.
  const parts = makeSigil().map((g) => g.center())
  const boxOf = (id: FormId) => {
    const box = new Box3()
    LAYOUTS[id].forEach(({ p, r, s }, k) => {
      const m = new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...r)), new Vector3(...s))
      box.union(new Box3().setFromBufferAttribute(parts[k].clone().applyMatrix4(m).attributes.position as never))
    })
    return box
  }
  const safe = boxOf('whole').expandByScalar(0.1)
  for (const id of IDS) {
    it(`${id} stays inside the whole mark's panel-safe box (on screen; depth only within the sway's reach)`, () => {
      const box = boxOf(id)
      expect(box.min.x).toBeGreaterThanOrEqual(safe.min.x); expect(box.max.x).toBeLessThanOrEqual(safe.max.x)
      expect(box.min.y).toBeGreaterThanOrEqual(safe.min.y); expect(box.max.y).toBeLessThanOrEqual(safe.max.y)
      expect(Math.max(-box.min.z, box.max.z)).toBeLessThanOrEqual(1)
    })
    it(`${id} puts no two parts in the same pose`, () => {
      const q = LAYOUTS[id]
      for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) {
        const same = dist(q[i].p, q[j].p) < 1e-3 && dist(q[i].r, q[j].r) < 1e-3 && dist(q[i].s, q[j].s) < 1e-3
        expect(same, `${id}: parts ${i} and ${j}`).toBe(false)
      }
    })
  }
  it('tome and anvil are their own shapes, not the mark', () => {
    for (const id of ['tome', 'anvil'] as const) expect(LAYOUTS[id].slice(1).filter((q, k) => dist(q.p, LAYOUTS.whole[k + 1].p) > 0.2).length).toBeGreaterThan(18)
  })
  it('tome is a book lying open (wider than tall)', () => {
    const t = boxOf('tome').getSize(new Vector3())
    expect(t.x).toBeGreaterThan(t.y)
  })
  it('anvil: a long horn to the left, a face and a base both wider than the waist', () => {
    const a = LAYOUTS.anvil, cx = a[0].p[0], reach = (lo: number, hi: number) => Math.max(...a.filter((q) => q.p[1] > lo && q.p[1] < hi).map((q) => Math.abs(q.p[0] - cx)))
    const waist = reach(0.45, 1.1)
    expect(reach(1.35, 1.9)).toBeGreaterThan(waist + 0.8) // face
    expect(reach(-0.5, 0.2)).toBeGreaterThan(waist + 0.6) // base and feet
    expect(boxOf('anvil').min.x).toBeLessThan(-1.9) // the horn's point
  })
  // Projects panel's top edge in the Core's depth plane, measured at 1440x900 and 1280x720 (about 2.15 in both), and Core.tsx's SCALE.
  const PROJECTS_PANEL_TOP = 2.15, CORE_SCALE = 0.65
  it('anvil stays above its floor, and at Projects the floor clears the panel top with margin (bob and tilt included)', () => {
    expect(boxOf('anvil').min.y).toBeGreaterThanOrEqual(ANVIL_FLOOR)
    expect(STOPS[2].core[1] + ANVIL_FLOOR * CORE_SCALE).toBeGreaterThan(PROJECTS_PANEL_TOP + 0.3)
  })
  it('no part turns more than a quarter turn in z between neighbouring stops', () => {
    for (let i = 1; i < FORM_OF.length; i++) LAYOUTS[FORM_OF[i]].forEach((q, k) => expect(Math.abs(q.r[2] - LAYOUTS[FORM_OF[i - 1]][k].r[2])).toBeLessThanOrEqual(Math.PI / 2 + 1e-9))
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
  it('blendInto writes the same pose as blend into the given object', () => {
    const out = newPose()
    expect(blendInto(out, a, b, 0.3, 2, 5)).toBe(out)
    expect(out).toEqual(blend(a, b, 0.3, 2, 5))
  })
  it('scatter is deterministic per part and zero at zero amount', () => {
    expect(scatter(7, 1.5)).toEqual(scatter(7, 1.5))
    expect(scatter(7, 1.5)).not.toEqual(scatter(8, 1.5))
    expect(scatter(7, 0).map(Math.abs)).toEqual([0, 0, 0])
  })
})
