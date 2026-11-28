import type { Theme } from '../theme'

/** World colours per theme. Plain data, so the DOM layer can import it without three. */
export type WorldPalette = {
  bg: string
  fog: string
  star: string
  /** 0 hides the stars (daylight). */
  starOpacity: number
  gate: string
  wire: string
  debris: string[]
  /** transmission > 0 makes the Core glass (daylight); thickness only matters then. */
  core: { color: string; emissive: string; transmission: number; thickness: number }
  edge: string
  glow: string
  /** Multiplier on glow-sprite opacity: normal blending on a pale sky wants less than additive. */
  glowOpacity: number
  gold: string
  /** Additive glows only read on a dark sky (spec §11). */
  additive: boolean
  panelText: string
  /** Forge edge-light and ember colour. */
  forge: { edge: string; ember: string }
  /** Hero belt debris. */
  belt: string
  /** Nav crystals and Guild role shards. */
  nav: { color: string; emissive: string }
  shard: { color: string; emissive: string }
  /** Directional light colour and ambient intensity. */
  sun: string
  ambient: number
  comet: { head: string; trail: string }
}

const DARK: WorldPalette = {
  bg: '#15121f',
  fog: '#15121f',
  star: '#cfc6ff',
  starOpacity: 0.7,
  gate: '#6f60a8',
  wire: '#4b4170',
  debris: ['#8f7ad6', '#d9d0ff', '#3a3256', '#b7a0ff'],
  core: { color: '#d4c4ff', emissive: '#3b2a7a', transmission: 0, thickness: 1.2 },
  edge: '#b7a0ff',
  glow: '#e3dcff',
  glowOpacity: 1,
  gold: '#ffe9b0',
  additive: true,
  panelText: '#ece8f5',
  forge: { edge: '#fff1cf', ember: '#ffd9a8' },
  belt: '#9a86e0',
  nav: { color: '#f4f0ff', emissive: '#8a70ff' },
  shard: { color: '#d9ccff', emissive: '#4a35a0' },
  sun: '#e9e2ff',
  ambient: 0.35,
  comet: { head: '#ffffff', trail: '#c9b8ff' },
}

// Daylight (spec §11): pale sky, darker indigo/slate world, glass Core, no stars, normal blending.
const LIGHT: WorldPalette = {
  bg: '#e9eff6',
  fog: '#dfe8f4',
  star: '#9aa6c4',
  starOpacity: 0,
  gate: '#4a4f86',
  wire: '#5b6390',
  debris: ['#3d3a78', '#5a5fa0', '#2a2d4f', '#5836c9'],
  core: { color: '#ece8ff', emissive: '#7d68cc', transmission: 0.9, thickness: 1.2 },
  edge: '#5836c9',
  glow: '#5836c9',
  glowOpacity: 0.7,
  gold: '#c98a1a',
  additive: false,
  panelText: '#161b2e',
  forge: { edge: '#8a5a00', ember: '#c98a1a' },
  belt: '#5a5fa0',
  nav: { color: '#4a4f86', emissive: '#5836c9' },
  shard: { color: '#4a4f86', emissive: '#3b2a7a' },
  sun: '#fff4e2',
  ambient: 0.9,
  comet: { head: '#3b2a7a', trail: '#5836c9' },
}

export const palette = (theme: Theme): WorldPalette => (theme === 'light' ? LIGHT : DARK)

const hex = (a: string, b: string, t: number) => {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16)
  const ch = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t)
  return '#' + ((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')
}
const mix = (a: unknown, b: unknown, t: number): unknown => {
  if (typeof a === 'string' && typeof b === 'string') return hex(a, b, t)
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t
  if (Array.isArray(a) && Array.isArray(b)) return b.map((v, k) => mix(a[k % a.length], v, t))
  if (a && b && typeof a === 'object' && typeof b === 'object')
    return Object.fromEntries(Object.entries(b).map(([k, v]) => [k, mix((a as Record<string, unknown>)[k], v, t)]))
  return b // booleans (blending) switch to the target at once
}
/** Palette part-way from `a` to `b` (t 0..1), for the theme crossfade. */
export const mixPalette = (a: WorldPalette, b: WorldPalette, t: number): WorldPalette =>
  t <= 0 ? a : t >= 1 ? b : (mix(a, b, t) as WorldPalette)
