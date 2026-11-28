import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { getUI, resetFlightUI, setUI, toast } from '../../src/flight/store'

beforeEach(() => { vi.useFakeTimers(); resetFlightUI() })
afterEach(() => vi.useRealTimers())

it('setUI notifies subscribers and merges', () => {
  setUI({ stop: 2 })
  expect(getUI().stop).toBe(2)
  expect(getUI().inspect).toBeNull()
  setUI({ whole: true })
  expect(getUI()).toMatchObject({ stop: 2, whole: true })
})
it('toast clears after 3200 ms', () => {
  toast('hi')
  expect(getUI().toast).toBe('hi')
  vi.advanceTimersByTime(3199); expect(getUI().toast).toBe('hi')
  vi.advanceTimersByTime(1); expect(getUI().toast).toBeNull()
})
