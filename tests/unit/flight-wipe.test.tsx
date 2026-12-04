import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Loader from '../../src/flight/Loader'
import { resetFlightUI, setUI } from '../../src/flight/store'
import Wipe from '../../src/flight/Wipe'

const reduce = (on: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: on }))
beforeEach(() => { vi.useFakeTimers(); reduce(false); resetFlightUI() })
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals() })

describe('wipe', () => {
  it('a stop set after mount with no visitor input (deep link) never plays', () => {
    const { container } = render(<Wipe />)
    act(() => setUI({ stop: 2 }))
    act(() => setUI({ stop: 3 }))
    expect(container.querySelector('[data-wipe]')).toBeNull()
    act(() => { window.dispatchEvent(new Event('keydown')); setUI({ stop: 1 }) })
    expect(container.querySelectorAll('[data-wipe="play"]')).toHaveLength(1)
  })
  it('is absent on first render and plays on a stop change', () => {
    const { container } = render(<Wipe />)
    expect(container.querySelector('[data-wipe]')).toBeNull()
    act(() => { window.dispatchEvent(new Event('keydown')); setUI({ stop: 2 }) })
    expect(container.querySelectorAll('[data-wipe="play"]')).toHaveLength(1)
  })
  it('restarts, never stacks, and is gone after 700 ms', () => {
    const { container } = render(<Wipe />)
    act(() => { window.dispatchEvent(new Event('keydown')); setUI({ stop: 2 }) })
    act(() => { vi.advanceTimersByTime(200) })
    act(() => setUI({ stop: 3 }))
    expect(container.querySelectorAll('[data-wipe]')).toHaveLength(1)
    act(() => { vi.advanceTimersByTime(650) })
    expect(container.querySelectorAll('[data-wipe]')).toHaveLength(1)
    act(() => { vi.advanceTimersByTime(100) })
    expect(container.querySelector('[data-wipe]')).toBeNull()
  })
  it('never plays under reduced motion', () => {
    reduce(true)
    const { container } = render(<Wipe />)
    act(() => { window.dispatchEvent(new Event('keydown')); setUI({ stop: 2 }) })
    expect(container.querySelector('[data-wipe]')).toBeNull()
  })
  it('never intercepts the pointer', () => {
    const { container } = render(<Wipe />)
    act(() => { window.dispatchEvent(new Event('keydown')); setUI({ stop: 1 }) })
    expect(container.querySelector<HTMLElement>('[data-wipe]')!.style.pointerEvents).toBe('none')
  })
})

describe('loader', () => {
  it('counts toward 90 while loading, 100 when ready, then unmounts', () => {
    const { container, rerender } = render(<Loader ready={false} />)
    expect(container.textContent).toMatch(/^\d{1,2}%$/)
    act(() => { vi.advanceTimersByTime(3000) })
    expect(container.textContent).toMatch(/^\d{1,2}%$/)
    expect(parseInt(container.textContent!)).toBeLessThan(91)
    rerender(<Loader ready />)
    expect(container.textContent).toBe('100%')
    act(() => { vi.advanceTimersByTime(400) })
    expect(container.textContent).toBe('')
  })
  it('just disappears on ready under reduced motion', () => {
    reduce(true)
    const { container, rerender } = render(<Loader ready={false} />)
    rerender(<Loader ready />)
    expect(container.textContent).toBe('')
  })
})
