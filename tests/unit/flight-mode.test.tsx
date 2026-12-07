import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useFlightMode } from '../../src/flight/mode'

let tier = 'full'
vi.mock('../../src/quality', () => ({ useQualityTier: () => tier }))

beforeEach(() => history.replaceState(null, '', '/'))

const modeFor = (t: string) => {
  tier = t
  return renderHook(() => useFlightMode()).result
}

describe('useFlightMode', () => {
  it('none (no WebGL) -> flat', () => expect(modeFor('none').current.mode).toBe('flat'))
  it('full, lite and static (reduced motion) -> flight', () => {
    for (const t of ['full', 'lite', 'static']) expect(modeFor(t).current.mode).toBe('flight')
  })
  it('a slow start never falls back to flat', () => {
    vi.useFakeTimers()
    const r = modeFor('full')
    act(() => void vi.advanceTimersByTime(60000))
    expect(r.current.mode).toBe('flight')
    vi.useRealTimers()
  })
  it('fail() (renderer crashed) -> flat', () => {
    const r = modeFor('full')
    act(() => r.current.fail())
    expect(r.current.mode).toBe('flat')
  })
  it('?mode=flat / ?mode=flight override the tier', () => {
    history.replaceState(null, '', '/?mode=flat')
    expect(modeFor('full').current.mode).toBe('flat')
    history.replaceState(null, '', '/?mode=flight')
    expect(modeFor('none').current.mode).toBe('flight')
  })
})
