// Where each of the sigil's 24 parts sits in each Core form. Pure data, no three import (keeps it testable and out of the 3D chunk's way).
import { SIGIL_SEGMENTS } from './sigilData'

export type FormId = 'whole' | 'tome' | 'anvil' | 'xp' | 'trophy' | 'envelope'

/** The form each stop shows: hero, Origin, Projects, Experience, Honours, Contact. */
export const FORM_OF: FormId[] = ['whole', 'tome', 'anvil', 'xp', 'trophy', 'envelope']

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

/** A stroke slot: centreline a → b in the front plane, then turned ry about the vertical through x = 0 (an open book's page), at depth z, depth scaled by d; an axis-aligned stroke's width scaled by w. */
type Slot = { a: P2; b: P2; ry?: number; z?: number; d?: number; w?: number }
const slotLen = (s: Slot) => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1])

/** Stroke k laid in slot s. Axis-aligned strokes stretch to the slot's length; diagonals keep theirs, centred on it. */
function lay(k: number, { a, b, ry = 0, z = 0, d = 1, w = 1 }: Slot): PartPose {
  const g = SEG[k], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
  const s: PartPose['s'] = [1, 1, d]
  if (g.along >= 0) { s[g.along] = (slotLen({ a, b }) + CAP) / (g.len + CAP); s[1 - g.along] = w }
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

/** How low the anvil reaches, in sigil units. At Projects the Core sits just above the panel (route STOPS[2].core), so the feet rest on this line and nothing goes below it. */
export const ANVIL_FLOOR = -0.45
const FOOT = ANVIL_FLOOR + 0.15 // a stroke is 0.2 thick: feet bottom out 0.05 above the floor

/** Anvil: a thick face with a long horn tapering left, the cross edge-on as a narrow waist with flared fillets, and a wide base on two feet. */
const anvil: PartPose[] = [
  pose([0.6, 0.78, 0], [0, Math.PI / 2, 0], [0.3, 0.27, 1.4]),
  ...deal([
    { a: [-0.55, 1.78], b: [1.8, 1.78], d: 2 }, { a: [-0.55, 1.58], b: [1.8, 1.58], d: 2 }, { a: [-0.4, 1.38], b: [1.8, 1.38], d: 2 }, // face
    { a: [1.2, 1.2], b: [1.8, 1.2], d: 2 }, // heel
    { a: [-0.55, 1.78], b: [-1.95, 1.78], d: 1.6 }, { a: [-0.5, 1.58], b: [-1.6, 1.7], d: 1.3 }, { a: [-0.3, 1.34], b: [-1.85, 1.72], d: 1 }, { a: [-0.3, 1.46], b: [-1.0, 1.56], d: 1.2 }, // horn: flat top, underside sloping up to the point
    { a: [0.25, 1.12], b: [-0.05, 1.3], d: 1.4 }, { a: [0.95, 1.12], b: [1.25, 1.3], d: 1.4 }, // waist flaring into the face
    { a: [0.25, 0.42], b: [-0.1, 0.18], d: 1.4 }, { a: [0.95, 0.42], b: [1.3, 0.18], d: 1.4 }, // and into the base
    { a: [-0.3, 0.12], b: [1.5, 0.12], d: 2 }, { a: [-0.7, -0.08], b: [1.85, -0.08], d: 2 }, // base
    { a: [-1.0, FOOT], b: [-0.3, FOOT], d: 2 }, { a: [1.2, FOOT], b: [1.9, FOOT], d: 2 }, // feet
    { a: [-0.4, 1.68], b: [0.4, 1.68], z: -0.4 }, { a: [0.6, 1.68], b: [1.4, 1.68], z: -0.4 }, { a: [0.0, 1.48], b: [0.8, 1.48], z: -0.4 }, { a: [1.0, 1.48], b: [1.7, 1.48], z: -0.4 }, // face, back
    { a: [-0.6, 1.7], b: [-1.4, 1.7], z: -0.3 }, // horn, back
    { a: [-0.4, 0.02], b: [0.4, 0.02], z: -0.4 }, { a: [0.6, 0.02], b: [1.4, 0.02], z: -0.4 }, // base, back
  ]),
]

/** Envelope: the outline as the axis-aligned strokes (a back panel behind for depth), the closed flap's V and the two bottom folds as chains of diagonals; the cross pressed small at the flap's tip as the wax seal. */
const EW = 1.7, ET = 1.1, EB = -1.05, TIP: P2 = [0, -0.2] // half width, top, bottom, flap tip
/** Slots along a → b, one per stroke length (scaled to fill it exactly). */
const chain = (a: P2, b: P2, lens: number[], z = 0.06): Slot[] => {
  const sum = lens.reduce((n, l) => n + l, 0)
  let t = 0
  return lens.map((l) => {
    const p = (u: number): P2 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
    const s = { a: p(t / sum), b: p((t + l) / sum), z }
    t += l
    return s
  })
}
const toward = (a: P2, b: P2, len: number): P2 => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + ((b[0] - a[0]) * len) / d, a[1] + ((b[1] - a[1]) * len) / d] }
const envelope: PartPose[] = [
  pose([TIP[0], TIP[1], 0.14], [0, 0, 0], [0.3, 0.3, 0.6]),
  ...deal([
    { a: [-EW, ET], b: [0, ET] }, { a: [0, ET], b: [EW, ET] }, { a: [-EW, EB], b: [0, EB] }, { a: [0, EB], b: [EW, EB] }, // top, bottom
    { a: [-EW, EB], b: [-EW, ET] }, { a: [EW, EB], b: [EW, ET] }, // sides
    { a: [-EW + 0.15, ET - 0.05], b: [EW - 0.15, ET - 0.05], z: -0.35 }, { a: [-EW + 0.15, EB + 0.05], b: [EW - 0.15, EB + 0.05], z: -0.35 }, // back panel
    { a: [-EW + 0.15, EB + 0.1], b: [-EW + 0.15, ET - 0.1], z: -0.35 }, { a: [EW - 0.15, EB + 0.1], b: [EW - 0.15, ET - 0.1], z: -0.35 },
    ...chain([-EW, ET], TIP, [0.64, 0.64, 0.46, 0.28]), ...chain([EW, ET], TIP, [0.64, 0.64, 0.46, 0.28]), // flap
    ...chain([-EW, EB], toward([-EW, EB], TIP, 1.12), [0.46, 0.66], 0.03), ...chain([EW, EB], toward([EW, EB], TIP, 1.08), [0.46, 0.32, 0.3], 0.03), // bottom folds
  ]),
]

/** XP bar: the cross small above as the level badge; the 10 axis-aligned strokes as equal cells left to right (they stretch, so all match); the diagonals laid flat end to end as the frame. */
const XP_Y = -0.45, XP_END = 1.7
const AX = SEG.map((_, k) => k).filter((k) => SEG[k].along >= 0).sort((i, j) => SEG[i].c[0] - SEG[j].c[0])
/** Part indices of the bar's cells, in fill order (left to right). */
export const XP_CELLS = AX.map((k) => k + 1)
const xp: PartPose[] = (() => {
  const out: PartPose[] = [pose([0, 0.75, 0.05], [0, 0, 0], [0.3, 0.3, 0.6])]
  AX.forEach((k, j) => { out[k + 1] = lay(k, { a: [-1.44 + 0.32 * j, XP_Y - 0.15], b: [-1.44 + 0.32 * j, XP_Y + 0.15], w: 1.2 }) })
  const [l, r, ...rest] = SEG.map((_, k) => k).filter((k) => SEG[k].along < 0).sort((i, j) => SEG[j].len - SEG[i].len)
  for (const [k, x] of [[l, -XP_END], [r, XP_END]]) out[k + 1] = lay(k, { a: [x, XP_Y - 0.32], b: [x, XP_Y + 0.32] }) // end caps
  // Top and bottom edges: the rest split evenly by length, each row overlapping evenly to span exactly ±1.75 (tucked into the end caps).
  const rows: number[][] = [[], []], tot = [0, 0]
  for (const k of rest) { const i = tot[0] <= tot[1] ? 0 : 1; rows[i].push(k); tot[i] += SEG[k].len + CAP }
  rows.forEach((row, i) => {
    const y = XP_Y + (i ? -0.42 : 0.42), o = (tot[i] - 3.5) / (row.length - 1)
    let x = -1.75
    for (const k of row.sort((a, b) => SEG[a].c[0] - SEG[b].c[0])) { out[k + 1] = lay(k, { a: [x + CAP / 2, y], b: [x + CAP / 2 + SEG[k].len, y] }); x += SEG[k].len + CAP - o }
  })
  return out
})()

/** Trophy cup: a wide rim, the bowl's sides narrowing to a short stem with a knot and collar, a stepped base, an ear handle each side; the cross face-on as the emblem on the bowl. */
const trophySide: Slot[] = [
  { a: [1.1, 1.55], b: [1.0, 0.92] }, { a: [1.0, 0.92], b: [0.7, 0.58] }, { a: [0.7, 0.58], b: [0.3, 0.36] }, // bowl side
  { a: [1.08, 1.42], b: [1.36, 1.42] }, { a: [1.5, 1.45], b: [1.5, 0.8] }, { a: [1.45, 0.8], b: [1.2, 0.6] }, // handle: arm out, down, back in
]
const trophy: PartPose[] = [
  pose([0, 0.92, 0.05], [0, 0, 0], [0.24, 0.24, 0.6]),
  ...deal([
    ...trophySide, ...trophySide.map(mirror),
    { a: [-1.1, 1.55], b: [1.1, 1.55] }, { a: [-0.32, 0.3], b: [0.32, 0.3] }, // rim, bowl bottom
    { a: [0, 0.25], b: [0, -0.45], w: 1.3 }, { a: [-0.25, -0.1], b: [0.25, -0.1] }, { a: [-0.35, -0.4], b: [0.35, -0.4] }, // stem, knot, collar
    { a: [-0.6, -0.6], b: [0.6, -0.6] }, { a: [-0.9, -0.85], b: [0.9, -0.85] }, { a: [-1.1, -1.1], b: [1.1, -1.1] }, // stepped base
    { a: [-0.98, 1.6], b: [-0.34, 1.6], z: -0.35 }, { a: [0.34, 1.6], b: [0.98, 1.6], z: -0.35 }, { a: [-0.33, -1.1], b: [0.33, -1.1], z: -0.35 }, // rim and base, back
  ]),
]

const RAW: Record<FormId, PartPose[]> = { whole, tome, anvil, xp, trophy, envelope }

/** Per form, in route order. Each part's z turn is moved by half turns (the prism looks the same) to the nearest of the previous stop's, so no part spins past a quarter turn between stops. */
export const LAYOUTS = {} as Record<FormId, PartPose[]>
FORM_OF.forEach((f, i) => {
  LAYOUTS[f] = i === 0 ? RAW[f] : RAW[f].map((q, k) => { const was = LAYOUTS[FORM_OF[i - 1]][k].r[2]; return { ...q, r: [q.r[0], q.r[1], was + wrap(q.r[2] - was)] } })
})
