import Lenis from 'lenis'
import { CHAPTERS, chapterForKey } from '../chapters'
import { getUI, setUI } from './store'

// Mirrors route.ts LAST; kept local so this DOM layer never pulls three.js into the entry chunk.
const LAST = 4
let lenis: Lenis | null = null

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
  if (lenis) lenis.scrollTo(yFor(k), { duration: 2.2 })
  else scrollTo(0, yFor(k))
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
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) lenis = new Lenis({ autoRaf: true, lerp: 0.08, wheelMultiplier: 0.85 })
  const hashStop = initialStopFromHash(location.hash)
  if (hashStop != null) scrollTo(0, yFor(hashStop))
  const onScroll = () => syncStop(progress())
  onScroll()
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('keydown', onFlightKey)
  return () => {
    removeEventListener('scroll', onScroll)
    removeEventListener('keydown', onFlightKey)
    lenis?.destroy()
    lenis = null
    document.body.style.overflow = ''
  }
}
