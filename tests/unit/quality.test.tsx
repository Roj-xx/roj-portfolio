import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getQualityTier, useQualityTier } from '../../src/quality'

const base = { width: 1280, coarsePointer: false, webgl: true, reducedMotion: false }

describe('getQualityTier', () => {
  it('no webgl beats everything', () => {
    expect(getQualityTier({ ...base, webgl: false, reducedMotion: true, width: 375 })).toBe('none')
  })
  it('reduced motion -> static', () => expect(getQualityTier({ ...base, reducedMotion: true })).toBe('static'))
  it('phone width -> lite', () => expect(getQualityTier({ ...base, width: 375 })).toBe('lite'))
  it('coarse pointer -> lite', () => expect(getQualityTier({ ...base, coarsePointer: true })).toBe('lite'))
  it('otherwise full', () => expect(getQualityTier(base)).toBe('full'))
})

describe('useQualityTier', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('re-evaluates on resize without remounting', () => {
    // jsdom has no WebGL; fake a canvas context so detection passes
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as never)
    vi.stubGlobal('innerWidth', 1280)
    const { result } = renderHook(() => useQualityTier())
    expect(result.current).toBe('full')
    act(() => {
      vi.stubGlobal('innerWidth', 375)
      window.dispatchEvent(new Event('resize'))
    })
    expect(result.current).toBe('lite')
  })
})

describe('useQualityTier legacy MediaQueryList', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('uses addListener/removeListener when addEventListener is missing', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as never)
    const addListener = vi.fn()
    const removeListener = vi.fn()
    vi.stubGlobal('matchMedia', () => ({ matches: false, addListener, removeListener }))
    const { unmount } = renderHook(() => useQualityTier())
    expect(addListener).toHaveBeenCalledTimes(2)
    expect(() => unmount()).not.toThrow()
    expect(removeListener).toHaveBeenCalledTimes(2)
  })
})
