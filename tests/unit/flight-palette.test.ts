import { describe, expect, it } from 'vitest'
import { mixPalette, palette } from '../../src/flight/palette'

const KEYS = ['bg', 'fog', 'star', 'starOpacity', 'gate', 'wire', 'debris', 'core', 'edge', 'glow', 'glowOpacity', 'gold', 'additive', 'panelText',
  'forge', 'belt', 'nav', 'shard', 'sun', 'ambient', 'comet', 'ink']
const BANNED = ['#5836c9', '#b7a0ff', '#8a70ff', '#6f60a8', '#d4c4ff', '#9a86e0']
const walk = (v: unknown): string[] =>
  typeof v === 'string' ? [v.toLowerCase()] : v && typeof v === 'object' ? Object.values(v).flatMap(walk) : []

describe('world palette', () => {
  it.each(['dark', 'light'] as const)('%s has every key', (t) => {
    const p = palette(t)
    expect(Object.keys(p).sort()).toEqual([...KEYS].sort())
    expect(p.debris.length).toBeGreaterThan(0)
    expect(Object.keys(p.core).sort()).toEqual(['color', 'emissive', 'thickness', 'transmission'])
    expect(Object.keys(p.comet).sort()).toEqual(['head', 'trail'])
  })
  it.each(['dark', 'light'] as const)('%s has a hex ink and no purple', (t) => {
    const p = palette(t)
    expect(p.ink).toMatch(/^#[0-9a-f]{6}$/i)
    expect(walk(p).filter((c) => BANNED.includes(c))).toEqual([])
  })
  it('additive blending only in dark', () => {
    expect(palette('dark').additive).toBe(true)
    expect(palette('light').additive).toBe(false)
  })
  it('light is paper with ink-brown and copper, glass Core, no stars', () => {
    const l = palette('light')
    expect(l.bg).toBe('#efe8dc')
    expect(l.ink).toBe('#b4561a')
    expect(l.edge).toBe('#b4561a')
    expect(l.starOpacity).toBe(0)
    expect(l.core.transmission).toBeCloseTo(0.9)
  })
  it('dark is charcoal ink with copper', () => {
    const d = palette('dark')
    expect(d.bg).toBe('#14110e')
    expect(d.edge).toBe('#d9772b')
    expect(d.panelText).toBe('#efe7da')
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
  it('ink mixes to a valid hex between the two', () => {
    const ch = (c: string, s: number) => (parseInt(c.slice(1), 16) >> s) & 255
    const m = mixPalette(d, l, 0.5).ink
    expect(m).toMatch(/^#[0-9a-f]{6}$/)
    for (const s of [16, 8, 0]) {
      expect(ch(m, s)).toBeGreaterThanOrEqual(Math.min(ch(d.ink, s), ch(l.ink, s)))
      expect(ch(m, s)).toBeLessThanOrEqual(Math.max(ch(d.ink, s), ch(l.ink, s)))
    }
  })
  it('booleans switch to the target at once', () => {
    expect(mixPalette(d, l, 0.01).additive).toBe(false)
    expect(mixPalette(l, d, 0.01).additive).toBe(true)
  })
})
