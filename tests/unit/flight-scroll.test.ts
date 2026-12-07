import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getUI, panelEls, resetFlightUI, scroll, setUI } from '../../src/flight/store'
import { SEGS, STEPS, goToStep, goToStop, initFlightScroll, initialStopFromHash, onFlightKey, syncStop } from '../../src/flight/scrollDriver'
import { holdStart, mapScroll, sectionVis, stepY } from '../../src/flight/scrollMap'

const key = (k: string, o: Partial<KeyboardEvent> = {}, target: EventTarget | null = document.body) =>
  ({ key: k, ctrlKey: false, metaKey: false, altKey: false, target, ...o }) as unknown as KeyboardEvent

const MAX = 8000 - 844 // scrollHeight - innerHeight below
const page = () => {
  vi.stubGlobal('innerWidth', 390); vi.stubGlobal('innerHeight', 844)
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(8000)
}

beforeEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  resetFlightUI()
  panelEls.length = 0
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
  it('sets stop and replaceState #projects at stop 2', () => {
    const spy = vi.spyOn(history, 'replaceState')
    syncStop(2)
    expect(getUI().stop).toBe(2)
    expect(spy).toHaveBeenCalledWith(null, '', '#projects')
    expect(location.hash).toBe('#projects')
  })
  it('hero clears the hash', () => {
    syncStop(2)
    syncStop(0)
    expect(getUI().stop).toBe(0)
    expect(location.hash).toBe('')
  })
  it('does nothing when the stop is unchanged', () => {
    const spy = vi.spyOn(history, 'replaceState')
    syncStop(0)
    expect(spy).not.toHaveBeenCalled()
  })
  it('updates step once per change, inside a hold too', () => {
    syncStop(2, 1)
    expect(getUI().step).toBe(1)
    const a = getUI()
    syncStop(2, 1)
    expect(getUI()).toBe(a) // no setUI: same object
    syncStop(2, 2)
    expect(getUI().step).toBe(2)
    expect(getUI()).not.toBe(a)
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
  it('#projects scrolls to the start of the Projects hold', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    page()
    history.replaceState(null, '', '/#projects')
    const spy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const stop = initFlightScroll()
    expect(spy).toHaveBeenCalledWith(0, holdStart(SEGS, 2) * MAX + 1)
    stop()
  })
})

describe('goToStop', () => {
  it('without a running driver scrolls to the start of the stop hold', () => {
    page()
    const spy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    goToStop(2)
    expect(spy).toHaveBeenCalledWith(0, holdStart(SEGS, 2) * MAX + 1)
  })
  it('every stop parks its section fully shown, even after the browser floors the pixel', () => {
    page()
    const spy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    for (let k = 1; k <= 5; k++) {
      goToStop(k)
      const m = mapScroll(SEGS, Math.floor(spy.mock.calls.at(-1)![1] as number) / MAX)
      expect(m).toMatchObject({ stop: k, step: 0 })
      expect(sectionVis(m, k - 1)).toBe(1)
    }
  })
})

describe('goToStep', () => {
  it('clamps the step to the stop and lands on it', () => {
    page()
    const spy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    goToStep(3, 99)
    const y = spy.mock.calls[0][1] as number
    expect(mapScroll(SEGS, y / MAX)).toMatchObject({ stop: 3, step: STEPS[2] - 1 })
    goToStep(3, -2)
    expect(mapScroll(SEGS, (spy.mock.calls[1][1] as number) / MAX)).toMatchObject({ stop: 3, step: 0 })
  })
  it('ignores the hero (stop 0), which has no steps', () => {
    page()
    const spy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    expect(() => goToStep(0, 1)).not.toThrow()
    expect(spy).not.toHaveBeenCalled()
  })
  it('every step lands on itself, even after the browser floors the pixel', () => {
    page()
    const spy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    SEGS.filter((g) => g.kind === 'hold').forEach((g) => {
      for (let k = 0; k < g.steps; k++) {
        goToStep(g.stop, k)
        const y = spy.mock.calls.at(-1)![1] as number
        expect(mapScroll(SEGS, Math.floor(y) / MAX)).toMatchObject({ stop: g.stop, step: k })
      }
    })
  })
})

describe('scroll', () => {
  it('maps the scroll into the store and writes --h and --v on each section', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    page()
    const els = [0, 1, 2, 3, 4].map(() => document.createElement('section'))
    els.forEach((el, i) => { panelEls[i] = el })
    const stop = initFlightScroll()
    vi.stubGlobal('scrollY', stepY(SEGS, 2, 1.5) * MAX)
    dispatchEvent(new Event('scroll'))
    expect(scroll.m).toMatchObject({ stop: 2, step: 1 })
    expect(scroll.vis).toEqual([0, 1, 0, 0, 0])
    expect(getUI()).toMatchObject({ stop: 2, step: 1 })
    expect(els[1].style.getPropertyValue('--h')).toBe(String(scroll.m.h))
    expect(els[1].style.getPropertyValue('--v')).toBe('1')
    expect(els[0].style.getPropertyValue('--h')).toBe('0')
    expect(els[0].style.getPropertyValue('--v')).toBe('0')
    stop()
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
  })
  it('keeps the step across a resize', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    page()
    const stop = initFlightScroll()
    vi.stubGlobal('scrollY', stepY(SEGS, 3, 3.5) * MAX)
    dispatchEvent(new Event('scroll'))
    expect(getUI()).toMatchObject({ stop: 3, step: 3 })
    const spy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    vi.stubGlobal('innerWidth', 844); vi.stubGlobal('innerHeight', 390)
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(3800)
    dispatchEvent(new Event('resize'))
    expect(spy).toHaveBeenCalledWith(0, expect.closeTo(stepY(SEGS, 3, 3.5) * (3800 - 390), 6))
    expect(getUI()).toMatchObject({ stop: 3, step: 3 })
    stop()
  })
})
