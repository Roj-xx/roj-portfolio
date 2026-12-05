import { afterEach, expect, test, vi } from 'vitest'

const scrollTo = vi.fn()
vi.mock('lenis', () => ({ default: class { scrollTo = scrollTo; stop() {} start() {} resize() {} on() {} destroy() {} } }))

import { goToStop, initFlightScroll, lockScroll } from '../../src/flight/scrollDriver'

afterEach(() => { vi.unstubAllGlobals(); scrollTo.mockClear() })

test('releasing the lock mid-flight drops the stale goal: a later resize keeps the real scroll, not the flight target', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('innerWidth', 1000); vi.stubGlobal('innerHeight', 500)
  let height = 1000
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, get: () => height })
  const stop = initFlightScroll()
  goToStop(5) // flight in progress: goal = 1
  lockScroll(true)
  lockScroll(false)
  scrollTo.mockClear()
  height = 2000; vi.stubGlobal('innerWidth', 800)
  dispatchEvent(new Event('resize'))
  expect(scrollTo).toHaveBeenCalledWith(0, expect.objectContaining({ immediate: true })) // progress 0, not 1 * 1500
  stop()
})
