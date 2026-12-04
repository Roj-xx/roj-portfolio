import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getUI, resetFlightUI, setUI } from '../../src/flight/store'
import { goToStop, initFlightScroll, initialStopFromHash, onFlightKey, syncStop } from '../../src/flight/scrollDriver'

const key = (k: string, o: Partial<KeyboardEvent> = {}, target: EventTarget | null = document.body) =>
  ({ key: k, ctrlKey: false, metaKey: false, altKey: false, target, ...o }) as unknown as KeyboardEvent

beforeEach(() => {
  vi.restoreAllMocks()
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  resetFlightUI()
  history.replaceState(null, '', '/')
})

describe('onFlightKey', () => {
  it('maps 1 -> 1 and 0 -> 0', () => {
    expect(onFlightKey(key('1'))).toBe(1)
    expect(onFlightKey(key('0'))).toBe(0)
    expect(onFlightKey(key('5'))).toBe(5)
  })
  it('ignores other keys, modifiers, inputs and an open inspect', () => {
    expect(onFlightKey(key('6'))).toBeNull()
    expect(onFlightKey(key('a'))).toBeNull()
    expect(onFlightKey(key('1', { ctrlKey: true }))).toBeNull()
    expect(onFlightKey(key('1', { metaKey: true }))).toBeNull()
    expect(onFlightKey(key('1', { altKey: true }))).toBeNull()
    expect(onFlightKey(key('0', { altKey: true }))).toBeNull()
    expect(onFlightKey(key('1', {}, document.createElement('input')))).toBeNull()
    setUI({ inspect: 0 })
    expect(onFlightKey(key('1'))).toBeNull()
  })
})

describe('syncStop', () => {
  it('sets stop and replaceState #projects at progress 0.4', () => {
    const spy = vi.spyOn(history, 'replaceState')
    syncStop(0.4)
    expect(getUI().stop).toBe(2)
    expect(spy).toHaveBeenCalledWith(null, '', '#projects')
    expect(location.hash).toBe('#projects')
  })
  it('hero clears the hash', () => {
    syncStop(0.4)
    syncStop(0.04)
    expect(getUI().stop).toBe(0)
    expect(location.hash).toBe('')
  })
  it('does nothing when the stop is unchanged', () => {
    const spy = vi.spyOn(history, 'replaceState')
    syncStop(0.02)
    expect(spy).not.toHaveBeenCalled()
  })
})

describe('initial hash', () => {
  it('#experience -> stop 3, unknown -> null', () => {
    expect(initialStopFromHash('#experience')).toBe(3)
    expect(initialStopFromHash('#origin')).toBe(1)
    expect(initialStopFromHash('#honours')).toBe(4)
    expect(initialStopFromHash('#contact')).toBe(5)
    expect(initialStopFromHash('')).toBeNull()
    expect(initialStopFromHash('#nope')).toBeNull()
  })
})

describe('goToStop', () => {
  it('without a running driver falls back to window.scrollTo', () => {
    const spy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    goToStop(2)
    expect(spy).toHaveBeenCalled()
  })
})

describe('resize', () => {
  it('ignores a URL-bar height change (same width, < 150 px) but keeps the stop on a real resize', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true })) // reduced motion: no Lenis, plain window.scrollTo
    const set = (w: number, h: number) => { vi.stubGlobal('innerWidth', w); vi.stubGlobal('innerHeight', h) }
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(8000)
    set(390, 844)
    const stop = initFlightScroll()
    const spy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    set(390, 790)
    dispatchEvent(new Event('resize'))
    expect(spy).not.toHaveBeenCalled()
    set(844, 390)
    dispatchEvent(new Event('resize'))
    expect(spy).toHaveBeenCalledTimes(1)
    stop()
    vi.unstubAllGlobals()
  })
})
