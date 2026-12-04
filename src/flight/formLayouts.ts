// Where each of the sigil's 24 parts sits in each Core form. Pure data, no three import (keeps it testable and out of the 3D chunk's way).
import { SIGIL_SEGMENTS } from './sigilData'

export type FormId = 'whole' | 'tome' | 'anvil' | 'xp' | 'trophy' | 'seal'

/** The form each stop shows: hero, Origin, Projects, Experience, Honours, Contact. */
export const FORM_OF: FormId[] = ['whole', 'tome', 'anvil', 'xp', 'trophy', 'seal']

/** One part's transform, in sigil units (the mark spans about ±2). Every part's geometry is centred on itself, so p is its centre and r spins it in place. */
export type PartPose = { p: [number, number, number]; r: [number, number, number]; s: [number, number, number] }

type P2 = readonly [number, number]
const pose = (p: PartPose['p'], r: PartPose['r'] = [0, 0, 0], s: PartPose['s'] = [1, 1, 1]): PartPose => ({ p, r, s })
const wrap = (a: number) => a - Math.PI * Math.round(a / Math.PI) // a prism looks the same turned half round: keep turns within ±π/2

// Part 0 is the cross (centred on the origin); parts 1-23 are the letter strokes, centred on their midpoints.
// A stroke is a prism built at its home angle, so only the axis-aligned ones can be stretched along their length; a diagonal would shear.
const SEG = SIGIL_SEGMENTS.map(([[ax, ay], [bx, by]]) => {
  const ang = Math.atan2(by - ay, bx - ax), along = Math.abs(Math.cos(ang)) > 0.999 ? 0 : Math.abs(Math.sin(ang)) > 0.999 ? 1 : -1
  return { c: [(ax + bx) / 2, (ay + by) / 2] as const, ang, len: Math.hypot(bx - ax, by - ay), along }
})
const CAP = 0.2 // a stroke's two end caps (twice LETTER_HALF)

/** A stroke slot: centreline a → b in the front plane, then turned ry about the vertical through x = 0 (an open book's page), at depth z, depth scaled by d. */
type Slot = { a: P2; b: P2; ry?: number; z?: number; d?: number }
const slotLen = (s: Slot) => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1])

/** Stroke k laid in slot s. Axis-aligned strokes stretch to the slot's length; diagonals keep theirs, centred on it. */
function lay(k: number, { a, b, ry = 0, z = 0, d = 1 }: Slot): PartPose {
  const g = SEG[k], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
  const s: PartPose['s'] = [1, 1, d]
  if (g.along >= 0) s[g.along] = (slotLen({ a, b }) + CAP) / (g.len + CAP)
  return pose([mx * Math.cos(ry), my, z - mx * Math.sin(ry)], [0, ry, wrap(Math.atan2(b[1] - a[1], b[0] - a[0]) - g.ang)], s)
}

/** The 23 strokes dealt into 23 slots, longest slot first: each takes the free stroke that fits it best (length, then distance from home, so the morph travels less). */
function deal(slots: Slot[]): PartPose[] {
  if (slots.length !== SEG.length) throw new Error(`form needs ${SEG.length} stroke slots, got ${slots.length}`)
  const out: PartPose[] = [], free = SEG.map((_, k) => k)
  const order = slots.map((_, i) => i).sort((i, j) => slotLen(slots[j]) - slotLen(slots[i]))
  for (const i of order) {
    const s = slots[i], D = slotLen(s), mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2
    const cost = (k: number) => (SEG[k].along >= 0 ? 0.3 * Math.abs(Math.log((D + CAP) / (SEG[k].len + CAP))) : 3 * Math.abs(D - SEG[k].len)) + 0.1 * Math.hypot(mx - SEG[k].c[0], my - SEG[k].c[1])
    const k = free.reduce((x, y) => (cost(y) < cost(x) ? y : x))
    free.splice(free.indexOf(k), 1)
    out[k] = lay(k, s)
  }
  return out // stroke k's pose; part k + 1 once the cross goes in front
}

const mirror = (s: Slot): Slot => ({ ...s, a: [-s.a[0], s.a[1]], b: [-s.b[0], s.b[1]], ry: -(s.ry ?? 0) })

const whole: PartPose[] = [pose([0, 0, 0]), ...SEG.map(({ c }) => pose([c[0], c[1], 0]))]

/** Open tome: the cross edge-on as the spine, the strokes as two pages opened in a shallow V (outlines and text lines), and a bookmark ribbon. */
const PAGE = 0.28 // how far each page turns toward the camera from the spine
const rightPage: Slot[] = ([
  { a: [0.22, 0.8], b: [0.74, 1.06] }, { a: [0.74, 1.08], b: [1.34, 1.14] }, { a: [1.34, 1.14], b: [1.88, 1.02] }, // top edge, curling up off the spine
  { a: [1.94, 1.0], b: [1.94, -1.02] }, // fore-edge
  { a: [0.22, -1.08], b: [1.94, -0.96] }, { a: [0.26, -1.3], b: [1.94, -1.18] }, // bottom edge and the page block under it
  { a: [0.48, 0.66], b: [1.62, 0.72] }, { a: [0.48, 0.34], b: [1.62, 0.38] }, { a: [0.48, 0.02], b: [1.62, 0.04] }, // text lines
  { a: [0.48, -0.3], b: [1.62, -0.3] }, { a: [0.48, -0.62], b: [1.2, -0.62] },
] satisfies Slot[]).map((s): Slot => ({ ...s, ry: -PAGE }))
const tome: PartPose[] = [
  pose([0, -0.04, -0.12], [0, Math.PI / 2, 0], [0.3, 0.64, 0.7]),
  ...deal([...rightPage, ...rightPage.map(mirror), { a: [0.08, -1.1], b: [0.08, -1.66] }]), // last: the bookmark ribbon
]

/** Anvil: a thick face with a horn tapering left, the cross edge-on as the waist, and a flared base on two feet. Squat and high in its box: at Projects the Core sits just above the panel, so the base stays above about -0.5. */
const anvil: PartPose[] = [
  pose([0.45, 0.45, 0], [0, Math.PI / 2, 0], [0.3, 0.22, 2]),
  ...deal([
    { a: [-0.9, 1.44], b: [1.8, 1.44], d: 2 }, { a: [-0.9, 1.24], b: [1.8, 1.24], d: 2 }, { a: [-0.6, 1.04], b: [1.8, 1.04], d: 2 }, // face
    { a: [1.2, 0.86], b: [1.8, 0.86], d: 2 }, // heel
    { a: [-0.85, 1.44], b: [-1.85, 1.44], d: 1.6 }, { a: [-0.85, 1.26], b: [-1.55, 1.32], d: 1.3 }, { a: [-0.55, 1.08], b: [-1.15, 1.2] }, // horn, tapering
    { a: [-0.05, 0.7], b: [-0.05, 0.2], d: 2 }, { a: [0.95, 0.7], b: [0.95, 0.2], d: 2 }, // waist sides
    { a: [-0.1, 0.74], b: [-0.3, 0.94], d: 1.6 }, { a: [1.0, 0.74], b: [1.2, 0.94], d: 1.6 }, // waist flaring into the face
    { a: [-0.1, 0.16], b: [-0.3, -0.04], d: 1.6 }, { a: [1.0, 0.16], b: [1.2, -0.04], d: 1.6 }, // and into the base
    { a: [-0.5, 0.0], b: [1.4, 0.0], d: 2 }, { a: [-0.85, -0.2], b: [1.75, -0.2], d: 2 }, // base
    { a: [-0.85, -0.4], b: [-0.15, -0.4], d: 2 }, { a: [1.05, -0.4], b: [1.75, -0.4], d: 2 }, // feet
    { a: [-0.6, 1.34], b: [0.2, 1.34], z: -0.4 }, { a: [0.9, 1.34], b: [1.7, 1.34], z: -0.4 }, { a: [0.1, 1.14], b: [0.9, 1.14], z: -0.4 }, // face, back
    { a: [1.0, 1.14], b: [1.7, 1.14], z: -0.4 },
    { a: [-0.5, -0.1], b: [0.3, -0.1], z: -0.4 }, { a: [0.6, -0.1], b: [1.4, -0.1], z: -0.4 }, // base, back
  ]),
]

/** Wax seal: the cross pressed small in the middle (the stamped mark), the strokes laid tangent round it as a thick rim. Each stroke keeps its home's angular order, and slots are spaced by stroke length so the overlap is even all round. */
const RIM = 1.75
const seal: PartPose[] = (() => {
  const out: PartPose[] = [pose([0, 0, -0.08], [0, 0, 0], [0.68, 0.68, 0.6])]
  const order = SEG.map((s, k) => ({ k, th: Math.atan2(s.c[1], s.c[0]) })).sort((x, y) => x.th - y.th)
  const total = SEG.reduce((n, s) => n + s.len + CAP, 0)
  let cum = 0
  for (const { k } of order) {
    const L = SEG[k].len + CAP, th = order[0].th + (2 * Math.PI * (cum + L / 2)) / total
    cum += L
    out[k + 1] = pose([RIM * Math.cos(th), RIM * Math.sin(th), 0.05], [0, 0, wrap(th + Math.PI / 2 - SEG[k].ang)], [1, 1, 1.5])
  }
  return out
})()

// shortcut: xp and trophy alias the whole mark until their layouts are authored (plan task 4).
const RAW: Record<FormId, PartPose[]> = { whole, tome, anvil, xp: whole, trophy: whole, seal }

/** Per form, in route order. Each part's z turn is moved by half turns (the prism looks the same) to the nearest of the previous stop's, so no part spins past a quarter turn between stops. */
export const LAYOUTS = {} as Record<FormId, PartPose[]>
FORM_OF.forEach((f, i) => {
  LAYOUTS[f] = i === 0 ? RAW[f] : RAW[f].map((q, k) => { const was = LAYOUTS[FORM_OF[i - 1]][k].r[2]; return { ...q, r: [q.r[0], q.r[1], was + wrap(q.r[2] - was)] } })
})
