import type { Theme } from '../theme'

/** World colours per theme. Plain data, so the DOM layer can import it without three. */
export type WorldPalette = {
  bg: string
  fog: string
  star: string
  gate: string
  wire: string
  debris: string[]
  core: { color: string; emissive: string; transmission: number }
  edge: string
  glow: string
  gold: string
  /** Additive glows only read on a dark sky (spec §11). */
  additive: boolean
  panelText: string
}

const DARK: WorldPalette = {
  bg: '#15121f',
  fog: '#15121f',
  star: '#cfc6ff',
  gate: '#6f60a8',
  wire: '#4b4170',
  debris: ['#8f7ad6', '#d9d0ff', '#3a3256', '#b7a0ff'],
  core: { color: '#d4c4ff', emissive: '#3b2a7a', transmission: 0 },
  edge: '#b7a0ff',
  glow: '#e3dcff',
  gold: '#ffe9b0',
  additive: true,
  panelText: '#ece8f5',
}

// Daylight (spec §11): pale sky, darker indigo/slate world, normal blending. Tuned visually in Task 8.
const LIGHT: WorldPalette = {
  bg: '#e9eff6',
  fog: '#dfe8f4',
  star: '#9aa6c4',
  gate: '#4a4f86',
  wire: '#5b6390',
  debris: ['#3d3a78', '#5a5fa0', '#2a2d4f', '#5836c9'],
  core: { color: '#ffffff', emissive: '#000000', transmission: 1 },
  edge: '#5836c9',
  glow: '#5836c9',
  gold: '#c98a1a',
  additive: false,
  panelText: '#161b2e',
}

export const palette = (theme: Theme): WorldPalette => (theme === 'light' ? LIGHT : DARK)
