import { describe, expect, it } from 'vitest'
import { palette } from '../../src/flight/palette'

const KEYS = ['bg', 'fog', 'star', 'gate', 'wire', 'debris', 'core', 'edge', 'glow', 'gold', 'additive', 'panelText', 'forge', 'belt', 'nav', 'shard']

describe('world palette', () => {
  it.each(['dark', 'light'] as const)('%s has every key', (t) => {
    const p = palette(t)
    expect(Object.keys(p).sort()).toEqual([...KEYS].sort())
    expect(p.debris.length).toBeGreaterThan(0)
    expect(Object.keys(p.core).sort()).toEqual(['color', 'emissive', 'transmission'])
  })
  it('additive blending only in dark', () => {
    expect(palette('dark').additive).toBe(true)
    expect(palette('light').additive).toBe(false)
  })
  it('light uses the daylight tokens', () => {
    expect(palette('light').bg).toBe('#e9eff6')
    expect(palette('light').fog).toBe('#dfe8f4')
    expect(palette('light').gold).toBe('#c98a1a')
  })
})
