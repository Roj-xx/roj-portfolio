// Pose math for the Core's break-apart morph. Pure, no three import; no time input, so it scrubs both ways and never shakes.
import { LAYOUTS, type FormId, type PartPose } from './formLayouts'

const hash = (i: number, k: number) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s) }

export const poseAt = (form: FormId, k: number): PartPose => LAYOUTS[form][k]

/** Part k's break-apart offset: outward from its home in the mark, jittered per part, with some depth. Same every call. */
export function scatter(k: number, amount: number): [number, number, number] {
  const [hx, hy] = LAYOUTS.whole[k].p, r = Math.hypot(hx, hy) || 1
  const x = hx / r + (hash(k, 1) - 0.5) * 0.8, y = hy / r + (hash(k, 2) - 0.5) * 0.8, z = (hash(k, 3) - 0.5) * 1.2
  const m = (amount * (0.6 + 0.4 * hash(k, 4))) / (Math.hypot(x, y, z) || 1)
  return [x * m, y * m, z * m]
}

const mix = (a: readonly number[], b: readonly number[], u: number) => a.map((v, i) => v * (1 - u) + b[i] * u) as [number, number, number]

/** a → b at u in 0..1, part k pushed out by its scatter, peaking at u = 0.5 and exactly zero at both ends. */
export function blend(a: PartPose, b: PartPose, u: number, scatterAmt: number, k: number): PartPose {
  const p = mix(a.p, b.p, u), off = scatter(k, scatterAmt * 4 * u * (1 - u))
  return { p: [p[0] + off[0], p[1] + off[1], p[2] + off[2]], r: mix(a.r, b.r, u), s: mix(a.s, b.s, u) }
}
