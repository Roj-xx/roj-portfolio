import { act, renderHook, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFlightMode } from '../../src/flight/mode'
import FlatPage from '../../src/FlatPage'

let tier = 'full'
vi.mock('../../src/quality', () => ({ useQualityTier: () => tier }))
vi.mock('../../src/core/CoreStage', () => ({ default: () => null }))

beforeEach(() => {
  sessionStorage.clear()
  history.replaceState(null, '', '/')
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())

const modeFor = (t: string) => {
  tier = t
  return renderHook(() => useFlightMode()).result
}

describe('useFlightMode', () => {
  it('none -> flat', () => expect(modeFor('none').current.mode).toBe('flat'))
  it('static -> flat', () => expect(modeFor('static').current.mode).toBe('flat'))
  it('static + sessionStorage flight=1 -> flight', () => {
    sessionStorage.setItem('flight', '1')
    expect(modeFor('static').current.mode).toBe('flight')
  })
  it('no flip at 8000ms if start() was never called', () => {
    const r = modeFor('full')
    expect(r.current.mode).toBe('flight')
    act(() => void vi.advanceTimersByTime(20000))
    expect(r.current.mode).toBe('flight')
  })
  it('flat 8000ms after start() without ready()', () => {
    const r = modeFor('full')
    act(() => void vi.advanceTimersByTime(5000))
    act(() => r.current.start())
    act(() => void vi.advanceTimersByTime(7999))
    expect(r.current.mode).toBe('flight')
    act(() => void vi.advanceTimersByTime(1))
    expect(r.current.mode).toBe('flat')
  })
  it('ready() after start() cancels the timeout', () => {
    const r = modeFor('lite')
    act(() => r.current.start())
    act(() => void vi.advanceTimersByTime(3000))
    act(() => r.current.ready())
    act(() => void vi.advanceTimersByTime(9000))
    expect(r.current.mode).toBe('flight')
  })
  it('fail() -> flat', () => {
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

describe('FlatPage "Try the 3D version"', () => {
  beforeEach(() => {
    vi.useRealTimers()
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
  })
  afterEach(() => vi.unstubAllGlobals())
  it('shown for static tier only', () => {
    tier = 'static'
    const { unmount } = render(<FlatPage />)
    expect(screen.getByRole('button', { name: 'Try the 3D version' })).toBeTruthy()
    unmount()
    tier = 'none'
    render(<FlatPage />)
    expect(screen.queryByRole('button', { name: 'Try the 3D version' })).toBeNull()
  })
})
