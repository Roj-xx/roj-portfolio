// Where each of the sigil's 24 parts sits in each Core form. Pure data, no three import (keeps it testable and out of the 3D chunk's way).
import { SIGIL_SEGMENTS } from './sigilData'

export type FormId = 'whole' | 'tome' | 'anvil' | 'xp' | 'trophy' | 'seal'

/** The form each stop shows: hero, Origin, Projects, Experience, Honours, Contact. */
export const FORM_OF: FormId[] = ['whole', 'tome', 'anvil', 'xp', 'trophy', 'seal']

/** One part's transform, in sigil units (the mark spans about ±2). Every part's geometry is centred on itself, so p is its centre and r spins it in place. */
export type PartPose = { p: [number, number, number]; r: [number, number, number]; s: [number, number, number] }

const pose = (p: PartPose['p'], r: PartPose['r'] = [0, 0, 0], s: PartPose['s'] = [1, 1, 1]): PartPose => ({ p, r, s })
const wrap = (a: number) => a - Math.PI * Math.round(a / Math.PI) // a prism looks the same turned half round: keep turns within ±π/2

// Part 0 is the cross (centred on the origin); parts 1-23 are the letter strokes, centred on their midpoints.
const SEG = SIGIL_SEGMENTS.map(([[ax, ay], [bx, by]]) => ({ c: [(ax + bx) / 2, (ay + by) / 2] as const, ang: Math.atan2(by - ay, bx - ax) }))

const whole: PartPose[] = [pose([0, 0, 0]), ...SEG.map(({ c }) => pose([c[0], c[1], 0]))]

/** Wax seal: the cross pressed small in the middle (the stamped mark), the strokes laid tangent round it as a thick rim. Each stroke takes the rim slot nearest its home, so the break-apart travels the least. */
const RIM = 1.75
const seal: PartPose[] = (() => {
  const out: PartPose[] = [pose([0, 0, -0.08], [0, 0, 0], [0.68, 0.68, 0.6])]
  const order = SEG.map((s, k) => ({ k, th: Math.atan2(s.c[1], s.c[0]) })).sort((x, y) => x.th - y.th)
  const th0 = order[0].th
  order.forEach(({ k }, slot) => {
    const th = th0 + (slot * 2 * Math.PI) / SEG.length
    out[k + 1] = pose([RIM * Math.cos(th), RIM * Math.sin(th), 0.05], [0, 0, wrap(th + Math.PI / 2 - SEG[k].ang)], [1, 1, 1.5])
  })
  return out
})()

// shortcut: tome, anvil, xp and trophy alias the whole mark until their layouts are authored (plan task 3).
export const LAYOUTS: Record<FormId, PartPose[]> = { whole, tome: whole, anvil: whole, xp: whole, trophy: whole, seal }
