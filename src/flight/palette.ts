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
  /** Route line and signature colour: the copper accent. */
  ink: string
}

const DARK: WorldPalette = {
  bg: '#14110e',
  fog: '#14110e',
  star: '#d8c9ae',
  starOpacity: 0.6,
  gate: '#8a6a4a',
  wire: '#4a3b2e',
  debris: ['#a8743f', '#e9dcc4', '#3a2e24', '#d9772b'],
  core: { color: '#e8d6bc', emissive: '#5a2a0e', transmission: 0, thickness: 1.2 },
  edge: '#d9772b',
  glow: '#f2c898',
  glowOpacity: 1,
  gold: '#f0c27a',
  additive: true,
  panelText: '#efe7da',
  forge: { edge: '#fff1cf', ember: '#ffb56b' },
  belt: '#a8896a',
  nav: { color: '#f6eedf', emissive: '#d9772b' },
  shard: { color: '#e4d2b6', emissive: '#7a3a12' },
  sun: '#fff0dc',
  ambient: 0.35,
  comet: { head: '#fff6e8', trail: '#e8a468' },
  ink: '#d9772b', // route line and signature: copper in both worlds
}

// Daylight: paper sky, ink-brown world, one copper accent, glass Core, no stars, normal blending.
const LIGHT: WorldPalette = {
  bg: '#efe8dc',
  fog: '#e6ddcd',
  star: '#a89880',
  starOpacity: 0,
  gate: '#5a4636',
  wire: '#6e5a48',
  debris: ['#2a1f17', '#5a4636', '#8a7660', '#b4561a'],
  core: { color: '#f3ebdd', emissive: '#c9772f', transmission: 0.9, thickness: 1.2 },
  edge: '#b4561a',
  glow: '#b4561a',
  glowOpacity: 0.7,
  gold: '#a8641a',
  additive: false,
  panelText: '#2a1f17',
  forge: { edge: '#7a3f0c', ember: '#b4561a' },
  belt: '#6e5a48',
  nav: { color: '#2a1f17', emissive: '#b4561a' },
  shard: { color: '#3a2c20', emissive: '#7a3a12' },
  sun: '#fff4e2',
  ambient: 0.9,
  comet: { head: '#2a1f17', trail: '#b4561a' },
  ink: '#b4561a',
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
