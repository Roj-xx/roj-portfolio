import { describe, expect, it } from 'vitest'
import { mixPalette, palette } from '../../src/flight/palette'

const KEYS = ['bg', 'fog', 'star', 'starOpacity', 'gate', 'wire', 'debris', 'core', 'edge', 'glow', 'glowOpacity', 'gold', 'additive', 'panelText',
  'forge', 'belt', 'nav', 'shard', 'sun', 'ambient', 'comet']

describe('world palette', () => {
  it.each(['dark', 'light'] as const)('%s has every key', (t) => {
    const p = palette(t)
    expect(Object.keys(p).sort()).toEqual([...KEYS].sort())
    expect(p.debris.length).toBeGreaterThan(0)
    expect(Object.keys(p.core).sort()).toEqual(['color', 'emissive', 'thickness', 'transmission'])
    expect(Object.keys(p.comet).sort()).toEqual(['head', 'trail'])
  })
  it('additive blending only in dark', () => {
    expect(palette('dark').additive).toBe(true)
    expect(palette('light').additive).toBe(false)
  })
  it('light uses the daylight tokens, glass Core, no stars', () => {
    const l = palette('light')
    expect(l.bg).toBe('#e9eff6')
    expect(l.fog).toBe('#dfe8f4')
    expect(l.gold).toBe('#c98a1a')
    expect(l.starOpacity).toBe(0)
    expect(l.core.transmission).toBeCloseTo(0.9)
  })
  it('dark keeps the spike light and comet colours', () => {
    const d = palette('dark')
    expect(d.sun).toBe('#e9e2ff')
    expect(d.comet).toEqual({ head: '#ffffff', trail: '#c9b8ff' })
  })
})

describe('mixPalette', () => {
  const d = palette('dark'), l = palette('light')
  it('t=0 and t=1 are the end palettes', () => {
    expect(mixPalette(d, l, 0)).toEqual(d)
    expect(mixPalette(d, l, 1)).toEqual(l)
  })
  it('lerps colours and numbers, nested and in arrays', () => {
    const m = mixPalette({ ...d, bg: '#000000', ambient: 0 }, { ...l, bg: '#ffffff', ambient: 1 }, 0.5)
    expect(m.bg).toBe('#808080')
    expect(m.ambient).toBe(0.5)
    expect(m.debris).toHaveLength(d.debris.length)
    expect(m.core.transmission).toBeCloseTo(l.core.transmission / 2)
  })
  it('booleans switch to the target at once', () => {
    expect(mixPalette(d, l, 0.01).additive).toBe(false)
    expect(mixPalette(l, d, 0.01).additive).toBe(true)
  })
})
