import Lenis from 'lenis'
import { CHAPTERS, chapterForKey } from '../chapters'
import { getUI, setUI } from './store'

// Mirrors route.ts LAST; kept local so this DOM layer never pulls three.js into the entry chunk.
const LAST = 4
let lenis: Lenis | null = null
/** A stop flight's destination progress until it lands or the user scrolls; a resize keeps it. */
let goal: number | null = null

const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight)
const progress = () => scrollY / maxScroll()
const yFor = (stop: number) => (stop / LAST) * maxScroll()

export const initialStopFromHash = (hash: string): number | null => {
  const i = CHAPTERS.findIndex((c) => c.id === hash.replace(/^#/, ''))
  return i < 0 ? null : i + 1
}

/** Current stop from scroll progress 0..1; records it in the store and the URL hash. */
export function syncStop(p: number) {
  const stop = Math.min(LAST, Math.max(0, Math.round(p * LAST)))
  if (stop === getUI().stop) return
  setUI({ stop })
  history.replaceState(null, '', stop === 0 ? location.pathname + location.search : '#' + CHAPTERS[stop - 1].id)
}

export function goToStop(k: number) {
  if (getUI().inspect != null) return // docked: rail, nav labels and the Core must not fly the camera away
  if (lenis) {
    goal = k / LAST
    lenis.scrollTo(yFor(k), { duration: 2.2, onComplete: () => { goal = null } })
  } else scrollTo(0, yFor(k))
}

/** Freeze/unfreeze page scrolling (inspect open): body overflow plus Lenis. */
export function lockScroll(on: boolean) {
  document.body.style.overflow = on ? 'hidden' : ''
  if (on) lenis?.stop()
  else lenis?.start()
}

/** 0-4 jump to a stop; returns the stop it went to, or null when ignored. */
export function onFlightKey(e: KeyboardEvent): number | null {
  if (getUI().inspect != null || !/^[0-4]$/.test(e.key)) return null
  // chapterForKey owns the modifier and input-target rules; it only knows 1-4, so ask it about "1".
  if (!chapterForKey({ key: '1', ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, target: e.target })) return null
  const k = Number(e.key)
  goToStop(k)
  return k
}

/** Start the scroll driver. Returns cleanup. */
export function initFlightScroll(): () => void {
  history.scrollRestoration = 'manual' // a reload starts at the hash's stop, not wherever the browser restores
  const hashStop = initialStopFromHash(location.hash)
  // Before Lenis exists: it reads its starting position from the page.
  if (hashStop != null) scrollTo(0, yFor(hashStop))
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) lenis = new Lenis({ autoRaf: true, lerp: 0.08, wheelMultiplier: 0.85 })
  let last = progress()
  let max = maxScroll()
  const onScroll = () => syncStop((last = progress()))
  lenis?.on('virtual-scroll', () => { goal = null }) // wheel/touch takes over from a stop flight
  // Resize/rotate changes the page height: keep the progress (or the flight's destination) so the stop holds.
  // Progress, not pixels: a key press can land between the layout change and this event.
  // Jumping is fine: the camera eases toward the scroll position on its own.
  const onResize = () => {
    const m = maxScroll()
    if (m === max) return
    max = m
    const y = (goal ?? last) * m
    goal = null // the jump lands there
    if (lenis) {
      lenis.resize() // its own size update is debounced; a stale limit would clamp a taller page's jump
      lenis.scrollTo(y, { immediate: true, force: true })
    } else scrollTo(0, y)
  }
  onScroll()
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', onResize)
  addEventListener('keydown', onFlightKey)
  return () => {
    removeEventListener('scroll', onScroll)
    removeEventListener('resize', onResize)
    removeEventListener('keydown', onFlightKey)
    lenis?.destroy()
    lenis = null
    goal = null
    document.body.style.overflow = ''
  }
}
