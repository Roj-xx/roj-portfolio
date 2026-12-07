import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fx, getUI, resetFlightUI, scroll, setUI, toast } from '../../src/flight/store'

beforeEach(() => { vi.useFakeTimers(); resetFlightUI() })
afterEach(() => vi.useRealTimers())

it('setUI notifies subscribers and merges', () => {
  setUI({ stop: 2 })
  expect(getUI().stop).toBe(2)
  expect(getUI().inspect).toBeNull()
  setUI({ whole: true })
  expect(getUI()).toMatchObject({ stop: 2, whole: true })
})
it('has no skill filter or Experience split state', () => {
  for (const k of ['skill', 'split', 'role']) expect(getUI()).not.toHaveProperty(k)
  expect(fx).not.toHaveProperty('comet')
})
it('resetFlightUI resets the mapped scroll', () => {
  scroll.m = { ...scroll.m, stop: 3, c: 3 }; scroll.vis = [0, 0, 1, 0, 0]
  resetFlightUI()
  expect(scroll.m.stop).toBe(0); expect(scroll.vis).toEqual([0, 0, 0, 0, 0])
})
it('toast clears after 3200 ms', () => {
  toast('hi')
  expect(getUI().toast).toBe('hi')
  vi.advanceTimersByTime(3199); expect(getUI().toast).toBe('hi')
  vi.advanceTimersByTime(1); expect(getUI().toast).toBeNull()
})
