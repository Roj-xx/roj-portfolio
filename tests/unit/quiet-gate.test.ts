import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { onQuiet } from '../../src/core/quietGate'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

test('fires after 800 ms of quiet', () => {
  const cb = vi.fn()
  onQuiet(800, cb)
  vi.advanceTimersByTime(799)
  expect(cb).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(cb).toHaveBeenCalledTimes(1)
})

test('continuous input postpones it, and it fires once', () => {
  const cb = vi.fn()
  onQuiet(800, cb)
  for (const type of ['scroll', 'wheel', 'touchmove', 'keydown', 'touchstart']) {
    vi.advanceTimersByTime(700)
    window.dispatchEvent(new Event(type))
  }
  expect(cb).not.toHaveBeenCalled()
  vi.advanceTimersByTime(800)
  expect(cb).toHaveBeenCalledTimes(1)
  window.dispatchEvent(new Event('scroll'))
  vi.advanceTimersByTime(2000)
  expect(cb).toHaveBeenCalledTimes(1)
})

test('cancel stops it', () => {
  const cb = vi.fn()
  onQuiet(800, cb)()
  vi.advanceTimersByTime(2000)
  expect(cb).not.toHaveBeenCalled()
})
