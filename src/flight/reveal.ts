/** Scroll-scrubbed reveal math. Pure: no three, no route imports (the caller passes the park gap). */
export const windowT = (v: number, from: number, to: number) =>
  to <= from ? (v >= from ? 1 : 0) : Math.min(1, Math.max(0, (v - from) / (to - from)))

/** 0 while the panel is 22+ units ahead, 1 once parked (dz <= gap + 1), smoothstep between. */
export function panelReveal(dz: number, gap: number): number {
  const t = windowT(22 - dz, 0, 22 - (gap + 1))
  return t * t * (3 - 2 * t)
}

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
