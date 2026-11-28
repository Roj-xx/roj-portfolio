import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { arriveRelic, collectRelic } from '../../src/flight/relics'
import { fx, getUI, relicArrived, resetFlightUI } from '../../src/flight/store'

beforeEach(() => { vi.useFakeTimers(); resetFlightUI() })
afterEach(() => vi.useRealTimers())
const at = { x: 0, y: 0, z: 0 }

it('collect marks the shard once and toasts', () => {
  collectRelic(0, at)
  expect(getUI().found).toEqual([true, false, false, false])
  expect(getUI().toast).toBe('Shard of Grit found')
  vi.advanceTimersByTime(4000)
  collectRelic(0, at)
  expect(getUI().toast).toBeNull()
})
it('arrive absorbs and counts', () => {
  arriveRelic(0)
  expect(relicArrived[0]).toBe(true)
  expect(fx.gold).toBe(1)
  expect(getUI().toast).toBe('The Core absorbs Grit · 1/4')
  expect(getUI().whole).toBe(false)
})
it('fourth arrival makes the Core whole after 900 ms', () => {
  ;[0, 1, 2, 3].forEach(arriveRelic)
  expect(getUI().whole).toBe(false)
  vi.advanceTimersByTime(899); expect(getUI().whole).toBe(false)
  vi.advanceTimersByTime(1)
  expect(getUI().whole).toBe(true)
  expect(getUI().toast).toBe('All four shards found. The Core is whole.')
})
