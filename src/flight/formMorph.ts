// Pose math for the Core's break-apart morph. Pure, no three import; no time input, so it scrubs both ways and never shakes.
import { FORM_OF, LAYOUTS, type FormId, type PartPose } from './formLayouts'

const XP_STOP = FORM_OF.indexOf('xp')
/** The share of the scroll from Experience toward Honours that fills the XP bar: the stretch where the camera still lingers on the Experience panel. */
export const XP_SCROLL = 0.18
/** The XP bar's filled fraction at route position c: empty at the Experience stop, full XP_SCROLL of the scroll on toward Honours.
 *  Near a stop c moves as 10x³ of the scroll x (route targetC's ease), so the cube root makes the fill track the scroll. */
export const xpFill = (c: number) => Math.min(1, Math.cbrt(Math.max(0, c - XP_STOP) / 10) / XP_SCROLL)
/** Lit (gold) cell count of an n-cell bar at fill f: none at 0, all at 1. */
export const litCells = (f: number, n: number) => Math.round(f * n)

const hash = (i: number, k: number) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s) }

export const poseAt = (form: FormId, k: number): PartPose => LAYOUTS[form][k]

/** Each part's break-apart direction at unit amount: outward from its home in the mark, jittered per part, with some depth. Fixed once. */
const DIRS = LAYOUTS.whole.map((_, k) => {
  const [hx, hy] = LAYOUTS.whole[k].p, r = Math.hypot(hx, hy) || 1
  const x = hx / r + (hash(k, 1) - 0.5) * 0.8, y = hy / r + (hash(k, 2) - 0.5) * 0.8, z = (hash(k, 3) - 0.5) * 1.2
  const m = (0.6 + 0.4 * hash(k, 4)) / (Math.hypot(x, y, z) || 1)
  return [x * m, y * m, z * m] as const
})

/** Part k's break-apart offset at this amount. Same every call. */
export const scatter = (k: number, amount: number): [number, number, number] => [DIRS[k][0] * amount, DIRS[k][1] * amount, DIRS[k][2] * amount]

/** a → b at u in 0..1 written into out (no allocation: the Core calls this 24 times a frame), part k pushed out by its scatter, peaking at u = 0.5 and exactly zero at both ends. */
export function blendInto(out: PartPose, a: PartPose, b: PartPose, u: number, scatterAmt: number, k: number): PartPose {
  const off = scatterAmt * 4 * u * (1 - u)
  for (let i = 0; i < 3; i++) {
    out.p[i] = a.p[i] * (1 - u) + b.p[i] * u + DIRS[k][i] * off
    out.r[i] = a.r[i] * (1 - u) + b.r[i] * u
    out.s[i] = a.s[i] * (1 - u) + b.s[i] * u
  }
  return out
}

export const newPose = (): PartPose => ({ p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1] })

/** blendInto a fresh pose. */
export const blend = (a: PartPose, b: PartPose, u: number, scatterAmt: number, k: number): PartPose => blendInto(newPose(), a, b, u, scatterAmt, k)
