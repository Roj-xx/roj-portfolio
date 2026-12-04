import { CHAPTERS, type ChapterId } from '../chapters'

/** depth: the sigil's extrusion, thin to full, the same stages as the flight Core. */
export type CoreParams = { depth: number; roughness: number; transmission: number; light: number; spread: number }

export const CORE_KEYFRAMES: Record<ChapterId, CoreParams> = {
  origin: { depth: 0.15, roughness: 0.8, transmission: 0, light: 0.4, spread: 0 },
  projects: { depth: 0.5, roughness: 0.15, transmission: 0.6, light: 1, spread: 0 },
  experience: { depth: 0.8, roughness: 0.2, transmission: 0.6, light: 0.9, spread: 1 },
  honours: { depth: 0.95, roughness: 0.12, transmission: 0.75, light: 1.05, spread: 0 },
  contact: { depth: 1.1, roughness: 0.05, transmission: 0.9, light: 1.2, spread: 0 },
}

const smooth = (x: number) => x * x * (3 - 2 * x)

/** t = chapter index + progress within that chapter, in [0, 4]; out-of-range clamps, NaN -> 0. */
export function coreStateAt(t: number): CoreParams {
  const last = CHAPTERS.length - 1
  const c = Number.isFinite(t) ? Math.min(Math.max(t, 0), last) : 0
  const i = Math.min(Math.floor(c), last - 1)
  const k = smooth(c - i)
  const a = CORE_KEYFRAMES[CHAPTERS[i].id]
  const b = CORE_KEYFRAMES[CHAPTERS[i + 1].id]
  const out = {} as CoreParams
  for (const key of Object.keys(a) as (keyof CoreParams)[]) out[key] = a[key] * (1 - k) + b[key] * k
  return out
}
