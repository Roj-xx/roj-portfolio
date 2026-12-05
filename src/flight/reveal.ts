/** Scroll-scrubbed reveal math. Pure: no three, no route imports (the caller passes the park gap). */
export const windowT = (v: number, from: number, to: number) =>
  to <= from ? (v >= from ? 1 : 0) : Math.min(1, Math.max(0, (v - from) / (to - from)))

/** 0 while the panel is 22+ units ahead, 1 once parked (dz <= gap + 1), smoothstep between. */
export function panelReveal(dz: number, gap: number): number {
  const t = windowT(22 - dz, 0, 22 - (gap + 1))
  return t * t * (3 - 2 * t)
}

// Read every frame, so the query is cached per matchMedia function (a test that stubs matchMedia gets a fresh one).
let rm: { fn: typeof matchMedia; mq: MediaQueryList } | undefined
export const reducedMotion = () => {
  if (typeof matchMedia !== 'function') return false
  if (rm?.fn !== matchMedia) rm = { fn: matchMedia, mq: matchMedia('(prefers-reduced-motion: reduce)') }
  return rm.mq.matches
}
