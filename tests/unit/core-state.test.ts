import { describe, expect, it } from 'vitest'
import { CORE_KEYFRAMES, coreStateAt } from '../../src/core/state'
import { fillTops, scrollToT } from '../../src/hooks/useScrollT'

describe('coreStateAt', () => {
  it('hits keyframes exactly', () => {
    expect(coreStateAt(0)).toEqual(CORE_KEYFRAMES.origin)
    expect(coreStateAt(1)).toEqual(CORE_KEYFRAMES.projects)
    expect(coreStateAt(2)).toEqual(CORE_KEYFRAMES.experience)
    expect(coreStateAt(3)).toEqual(CORE_KEYFRAMES.honours)
    expect(coreStateAt(4)).toEqual(CORE_KEYFRAMES.contact)
  })
  it('interpolates between keyframes', () => {
    const r = coreStateAt(0.5).roughness
    expect(r).toBeGreaterThan(0.15)
    expect(r).toBeLessThan(0.8)
  })
  it('clamps and tolerates NaN', () => {
    expect(coreStateAt(-2)).toEqual(CORE_KEYFRAMES.origin)
    expect(coreStateAt(9)).toEqual(CORE_KEYFRAMES.contact)
    expect(coreStateAt(NaN)).toEqual(CORE_KEYFRAMES.origin)
  })
})

describe('scrollToT', () => {
  const tops = [0, 1000, 2500, 4000]
  it('maps section tops to integers', () => {
    expect(scrollToT(0, tops, 4400)).toBe(0)
    expect(scrollToT(1000, tops, 4400)).toBe(1)
    expect(scrollToT(1750, tops, 4400)).toBe(1.5)
    expect(scrollToT(2500, tops, 4400)).toBe(2)
  })
  it('short last section: t reaches 3 exactly at max scroll', () => {
    // contact top (4000) is below max scroll (3500): it can never reach the top
    const t = [0, 1000, 2000, 4000]
    expect(scrollToT(2750, t, 3500)).toBe(2.5)
    expect(scrollToT(3500, t, 3500)).toBe(3)
  })
  it('clamps and handles degenerate input', () => {
    expect(scrollToT(-50, tops, 4400)).toBe(0)
    expect(scrollToT(9999, tops, 4400)).toBe(3)
    expect(scrollToT(0, [0, 0, 0, 0], 0)).toBe(3)
  })
})

describe('fillTops', () => {
  it('missing sections inherit the previous top', () => {
    expect(fillTops([0, null, 2000, null])).toEqual([0, 0, 2000, 2000])
    expect(fillTops([0, 1000, null, 3000])).toEqual([0, 1000, 1000, 3000])
  })
})
