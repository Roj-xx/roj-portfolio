import Lenis from 'lenis'
import { getBeyond } from '../beyond'
import { CHAPTERS, chapterForKey } from '../chapters'
import { content } from '../content'
import { reducedMotion } from './reveal'
import { buildSegments, holdStart, mapScroll, sectionVis, stepY } from './scrollMap'
import { getUI, panelEls, scroll, setUI } from './store'

// Mirrors route.ts LAST (stop 0 plus one per chapter); kept local so this DOM layer never pulls three.js into the entry chunk. A unit test pins it to STOPS.
export const LAST = CHAPTERS.length
const roles = (k: 'work' | 'lead') => content.experience.filter((e) => e.kind === k).length
/** Steps held at each chapter stop. Experience steps through its longer column, work or lead. */
export const STEPS: number[] = [1, content.projects.length, Math.max(roles('work'), roles('lead')), 2, 1]
export const SEGS = buildSegments(STEPS)
let lenis: Lenis | null = null
/** A stop flight's destination progress until it lands or the user scrolls; a resize keeps it. */
let goal: number | null = null
/** The stop a goToStop flight is headed for: its panel takes focus on arrival, unless the user has moved focus on. */
let arrive: number | null = null

const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight)
const progress = () => scrollY / maxScroll()
// +1 px past a hold's start (not the hero's top): the browser floors the pixel, which would land in the fly at just under full visibility.
const yFor = (stop: number) => holdStart(SEGS, stop) * maxScroll() + (stop > 0 ? 1 : 0)

export const initialStopFromHash = (hash: string): number | null => {
  const i = CHAPTERS.findIndex((c) => c.id === hash.replace(/^#/, ''))
  return i < 0 ? null : i + 1
}

/** Write the mapped scroll onto each section: --h (hold progress, current stop only), --v (visibility), --rv (its reveal: complete at once under reduced motion), --pe (clickable from half shown), and hidden at 0. */
export function applySections() {
  const { m, vis } = scroll, still = reducedMotion()
  panelEls.forEach((el, ch) => {
    if (!el) return
    const v = vis[ch]
    el.style.setProperty('--h', String(ch + 1 === m.stop ? m.h : 0))
    el.style.setProperty('--v', String(v))
    el.style.setProperty('--rv', still ? '1' : String(v))
    el.style.setProperty('--pe', v >= 0.5 ? 'auto' : 'none')
    el.style.visibility = v > 0 ? 'visible' : 'hidden'
  })
}

/** Map scroll progress p in 0..1 into the store, the section vars, the stop and the step. */
function update(p: number) {
  const m = (scroll.m = mapScroll(SEGS, p))
  scroll.vis = CHAPTERS.map((_, ch) => sectionVis(m, ch))
  applySections()
  syncStop(m.stop, m.step)
}

/** Records the mapped stop and step in the store, and the stop in the URL hash. */
export function syncStop(stop: number, step = 0) {
  const ui = getUI()
  if (stop === ui.stop) { if (step !== ui.step) setUI({ step }); return }
  setUI({ stop, step })
  history.replaceState(null, '', stop === 0 ? location.pathname + location.search : '#' + CHAPTERS[stop - 1].id)
  focusArrived()
}

/** Focus the arrived panel if focus was left on the way: on the page, a nav label (it fades out), the rail or the skip link. */
function focusArrived() {
  const k = arrive
  if (k == null || getUI().stop !== k) return
  const a = document.activeElement
  const el = panelEls[k - 1]
  const own = a?.closest('.panel') // focus inside another panel is about to go inert: hand it over too
  if (a && a !== document.body && !a.matches('.navlabel, .rail button, .skip') && (!own || own === el)) { arrive = null; return }
  if (!el) { arrive = null; return }
  el.focus({ preventScroll: true })
  if (document.activeElement === el) arrive = null
  else requestAnimationFrame(focusArrived) // still inert or not shown yet (React commit, scene loading): next frame
}

export function goToStop(k: number) {
  if (getUI().inspect != null || getBeyond().open) return // a sheet or layer is open: rail, nav labels and the Core must not fly the camera away
  arrive = k > 0 ? k : null
  if (lenis) {
    goal = holdStart(SEGS, k)
    lenis.scrollTo(yFor(k), { duration: 2.2, onComplete: () => { goal = null; focusArrived() } })
  } else scrollTo(0, yFor(k))
  focusArrived() // already at that stop: no stop change will call it
}

/** Scroll to step `step` of chapter stop `stop` (1-5), clamped to that stop's steps. */
export function goToStep(stop: number, step: number) {
  if (stop < 1) return // the hero has no steps
  // +1 px: stepY is the exact edge with the previous step, and float error or the browser's pixel rounding would land just short of it.
  const y = stepY(SEGS, stop, Math.min(STEPS[stop - 1] - 1, Math.max(0, step))) * maxScroll() + 1
  if (lenis) lenis.scrollTo(y, { duration: 0.6 })
  else scrollTo(0, y)
}

/** Freeze/unfreeze page scrolling (inspect open): body overflow plus Lenis. */
export function lockScroll(on: boolean) {
  document.body.style.overflow = on ? 'hidden' : ''
  if (on) lenis?.stop()
  else { goal = null; lenis?.start() } // a flight interrupted by the lock never reached onComplete: its stale goal would hijack the next resize
}

/** 0-5 jump to a stop; returns the stop it went to, or null when ignored. */
export function onFlightKey(e: KeyboardEvent): number | null {
  if (getUI().inspect != null || getBeyond().open || !/^[0-5]$/.test(e.key)) return null
  // chapterForKey owns the modifier and input-target rules; it only knows 1-5, so ask it about "1".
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
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) lenis = new Lenis({ autoRaf: true, lerp: 0.08, wheelMultiplier: 0.85, allowNestedScroll: true }) // a portrait section taller than its band scrolls itself
  let last = progress()
  let max = maxScroll()
  let size = [innerWidth, innerHeight]
  const onScroll = () => update((last = progress()))
  lenis?.on('virtual-scroll', () => { goal = null; arrive = null }) // wheel/touch takes over from a stop flight
  // Resize/rotate changes the page height: keep the progress (or the flight's destination) so the stop holds.
  // Progress, not pixels: a key press can land between the layout change and this event.
  // Jumping is fine: the camera eases toward the scroll position on its own.
  const onResize = () => {
    // A phone's URL bar showing or hiding mid-fling is not a layout change: jumping then would yank the scroll.
    if (innerWidth === size[0] && Math.abs(innerHeight - size[1]) < 150) return
    size = [innerWidth, innerHeight]
    const m = maxScroll()
    if (m === max) return
    max = m
    last = goal ?? last
    goal = null // the jump lands there
    const y = last * m
    if (lenis) {
      lenis.resize() // its own size update is debounced; a stale limit would clamp a taller page's jump
      lenis.scrollTo(y, { immediate: true, force: true })
    } else scrollTo(0, y)
    update(last)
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
    arrive = null
    document.body.style.overflow = ''
  }
}
