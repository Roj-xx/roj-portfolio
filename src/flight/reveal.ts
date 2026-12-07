// Read every frame, so the query is cached per matchMedia function (a test that stubs matchMedia gets a fresh one).
let rm: { fn: typeof matchMedia; mq: MediaQueryList } | undefined
export const reducedMotion = () => {
  if (typeof matchMedia !== 'function') return false
  if (rm?.fn !== matchMedia) rm = { fn: matchMedia, mq: matchMedia('(prefers-reduced-motion: reduce)') }
  return rm.mq.matches
}
