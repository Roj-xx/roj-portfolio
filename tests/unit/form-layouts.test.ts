import { Box3, Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { ANVIL_FLOOR, FORM_OF, LAYOUTS, XP_CELLS, type FormId } from '../../src/flight/formLayouts'
import { blend, blendInto, litCells, newPose, poseAt, scatter, XP_SCROLL, xpFill } from '../../src/flight/formMorph'
import { CAM_GAP, PORTRAIT_BAND_TOP, PORTRAIT_CORE, STOPS } from '../../src/flight/route'
import { makeSigil } from '../../src/flight/scene/sigil'

const IDS: FormId[] = ['whole', 'tome', 'anvil', 'xp', 'trophy', 'envelope']
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

describe('form layouts', () => {
  it('every form has exactly 24 finite poses', () => {
    expect(Object.keys(LAYOUTS).sort()).toEqual([...IDS].sort())
    for (const id of IDS) {
      expect(LAYOUTS[id]).toHaveLength(24)
      LAYOUTS[id].forEach(({ p, r, s }) => [...p, ...r, ...s].forEach((v) => expect(Number.isFinite(v)).toBe(true)))
    }
  })
  it('one form per stop: hero whole, Contact envelope', () => {
    expect(FORM_OF).toHaveLength(STOPS.length)
    expect(FORM_OF[0]).toBe('whole')
    expect(FORM_OF[STOPS.length - 1]).toBe('envelope')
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
  it('envelope moves the letters off their home (a different shape)', () => {
    const moved = LAYOUTS.envelope.slice(1).filter((q, k) => dist(q.p, LAYOUTS.whole[k + 1].p) > 0.2)
    expect(moved.length).toBeGreaterThan(18)
  })

  // Every stop's Core spot was laid out around the whole mark: no form may outgrow its footprint on screen, and depth stays within what the sway can swing into view.
  const parts = makeSigil().map((g) => g.center())
  const partBox = (id: FormId, k: number) => {
    const { p, r, s } = LAYOUTS[id][k]
    const m = new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...r)), new Vector3(...s))
    return new Box3().setFromBufferAttribute(parts[k].clone().applyMatrix4(m).attributes.position as never)
  }
  const boxOf = (id: FormId, ks = LAYOUTS[id].map((_, k) => k)) => ks.reduce((box, k) => box.union(partBox(id, k)), new Box3())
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
  it('tome, anvil, xp and trophy are their own shapes, not the mark', () => {
    for (const id of ['tome', 'anvil', 'xp', 'trophy'] as const) expect(LAYOUTS[id].slice(1).filter((q, k) => dist(q.p, LAYOUTS.whole[k + 1].p) > 0.2).length).toBeGreaterThan(18)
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
  // Phone (390x844, 360x740): the Core is pinned in the strip above the panel, which starts PORTRAIT_BAND_TOP down the screen.
  it('portrait: every form fits on screen in the strip above the panel (bob and tilt included)', () => {
    expect(PORTRAIT_CORE).toEqual({ x: -0.55, y: 4.63, fit: 0.48 }); expect(PORTRAIT_BAND_TOP).toBe(0.15)
    const half = (CAM_GAP + 1.5) * Math.tan(MathUtils.degToRad(55 / 2)), s = CORE_SCALE * PORTRAIT_CORE.fit, BOB = 0.12
    const bandTop = half * (1 - 2 * PORTRAIT_BAND_TOP) // world y of the panel band's top edge at the Core's depth
    for (const id of IDS) {
      const b = boxOf(id), z = Math.max(-b.min.z, b.max.z) * 0.12 // rotateX tilt
      expect(PORTRAIT_CORE.y + b.max.y * s + z + BOB, `${id} top`).toBeLessThan(half)
      expect(PORTRAIT_CORE.y + b.min.y * s - z - BOB, `${id} bottom`).toBeGreaterThan(bandTop)
      for (const aspect of [390 / 844, 360 / 740]) {
        const reach = (Math.max(-b.min.x, b.max.x) + Math.max(-b.min.z, b.max.z) * Math.sin(0.45)) * s // sway turns depth into width
        expect(Math.abs(PORTRAIT_CORE.x) + reach, `${id} sides`).toBeLessThan(half * aspect)
      }
    }
  })
  it('xp: ten equal, upright cells in a row, left to right in fill order, inside a bar far wider than tall', () => {
    expect(XP_CELLS).toHaveLength(10)
    const cells = XP_CELLS.map((k) => partBox('xp', k)), size = (b: Box3) => b.getSize(new Vector3())
    cells.forEach((b, j) => {
      expect(size(b).y).toBeCloseTo(size(cells[0]).y, 6)
      expect(size(b).x).toBeCloseTo(size(cells[0]).x, 6)
      expect(size(b).y).toBeGreaterThan(size(b).x)
      expect(b.getCenter(new Vector3()).y).toBeCloseTo(cells[0].getCenter(new Vector3()).y, 6)
      if (j) expect(b.min.x).toBeGreaterThan(cells[j - 1].max.x) // a gap between neighbours
    })
    const bar = size(boxOf('xp', LAYOUTS.xp.map((_, k) => k).slice(1))) // all but the badge
    expect(bar.x).toBeGreaterThan(3 * bar.y)
  })
  it('trophy: rim and base wider than the stem, handles reaching past the bowl', () => {
    // Half-width reached by the parts centred in a height band (the cup is symmetric about x = 0).
    const reach = (lo: number, hi: number) => Math.max(...LAYOUTS.trophy.flatMap((q, k) => (q.p[1] > lo && q.p[1] < hi ? [partBox('trophy', k).max.x] : [])))
    const stem = reach(-0.5, 0.2), rim = reach(1.5, 1.7)
    expect(rim).toBeGreaterThan(stem + 0.6)
    expect(reach(-1.2, -0.7)).toBeGreaterThan(stem + 0.6) // base
    expect(reach(0.6, 1.5)).toBeGreaterThan(rim + 0.2) // handles out past the rim's ends
  })
  it('no part turns more than a quarter turn in z between neighbouring stops', () => {
    for (let i = 1; i < FORM_OF.length; i++) LAYOUTS[FORM_OF[i]].forEach((q, k) => expect(Math.abs(q.r[2] - LAYOUTS[FORM_OF[i - 1]][k].r[2])).toBeLessThanOrEqual(Math.PI / 2 + 1e-9))
  })
})

describe('form morph', () => {
  const a = poseAt('whole', 5), b = poseAt('envelope', 5)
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
  it('xp fill: empty up to the Experience stop, rising with c, full early on the way to Honours and after', () => {
    const xp = FORM_OF.indexOf('xp'), full = xp + 10 * XP_SCROLL ** 3
    for (const c of [0, 2.5, xp]) expect(xpFill(c)).toBe(0)
    for (const c of [full + 1e-9, xp + 0.5, xp + 1, 5]) expect(xpFill(c)).toBe(1)
    let was = 0
    for (let c = xp; c <= full; c += 0.001) { expect(xpFill(c)).toBeGreaterThanOrEqual(was); was = xpFill(c) }
    expect(xpFill(xp + 0.5 * (full - xp))).toBeGreaterThan(0.5) // the cube root front-loads it, as the scroll does
  })
  it('lit cells: none when empty, all when full', () => {
    expect(litCells(0, 10)).toBe(0)
    expect(litCells(0.5, 10)).toBe(5)
    expect(litCells(1, 10)).toBe(10)
  })
})
