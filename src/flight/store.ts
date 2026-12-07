import { useSyncExternalStore } from 'react'
import { buildSegments, mapScroll, type Mapped } from './scrollMap'

export type FlightUI = {
  stop: number
  step: number
  inspect: number | null
  skill: string | null
  split: boolean
  role: number
  found: boolean[]
  whole: boolean
  toast: string | null
  nav: number
}
const initial = (): FlightUI => ({ stop: 0, step: 0, inspect: null, skill: null, split: false, role: -1, found: [false, false, false, false], whole: false, toast: null, nav: -1 })

let ui = initial()
const subs = new Set<() => void>()
export const getUI = () => ui
export const setUI = (p: Partial<FlightUI>) => { ui = { ...ui, ...p }; subs.forEach((f) => f()) }
export const useFlightUI = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, getUI)

/** The mapped scroll and each chapter section's visibility, written by the scroll driver on every scroll and resize. Starts at the top of the page. */
export const scroll: { m: Mapped; vis: number[] } = { m: mapScroll(buildSegments([1]), 0), vis: [0, 0, 0, 0, 0] }

export const fx = { pulse: 0, flash: 0, gold: 0, comet: -1 }
export const relicArrived = [false, false, false, false]
export const panelEls: (HTMLElement | null)[] = []
/** The Contact whisper button, when shown: the scene writes its position each frame. */
export const beyondHint: { el: HTMLElement | null } = { el: null }
export const navLabelEls: (HTMLButtonElement | null)[] = []

let toastTimer: ReturnType<typeof setTimeout> | undefined
export const toast = (msg: string) => {
  setUI({ toast: msg })
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => setUI({ toast: null }), 3200)
}

/** Tests only. */
export const resetFlightUI = () => {
  clearTimeout(toastTimer)
  ui = initial()
  fx.pulse = 0; fx.flash = 0; fx.gold = 0; fx.comet = -1
  relicArrived.fill(false)
  subs.forEach((f) => f())
}
