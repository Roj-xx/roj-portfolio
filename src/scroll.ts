import Lenis from 'lenis'
import { chapterFromHash, type ChapterId } from './chapters'

let lenis: Lenis | null = null

function scrollTo(id: ChapterId, immediate = false) {
  const el = document.getElementById(id)
  if (!el) return
  // Lenis and scrollIntoView both honour CSS scroll-margin-top (the nav offset).
  if (lenis) lenis.scrollTo(el, { immediate })
  else el.scrollIntoView({ behavior: 'auto' })
}

/** Scroll to a chapter, record it in history, and move focus into it (keys + nav clicks). */
export function goToChapter(id: ChapterId) {
  if (location.hash !== '#' + id) history.pushState(null, '', '#' + id)
  scrollTo(id)
  document.getElementById(id)?.focus({ preventScroll: true })
}

/** Freeze/unfreeze page scrolling (sheet open): body overflow plus Lenis. */
export function setScrollLocked(locked: boolean) {
  document.body.style.overflow = locked ? 'hidden' : ''
  if (locked) lenis?.stop()
  else lenis?.start()
}

/** Start Lenis (unless reduced motion), honour the initial hash and back/forward. Returns cleanup. */
export function initScroll(): () => void {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) lenis = new Lenis({ autoRaf: true })
  const sync = (immediate: boolean) => scrollTo(chapterFromHash(location.hash) ?? 'origin', immediate)
  let live = true
  if (chapterFromHash(location.hash)) {
    sync(true)
    const y0 = scrollY
    // Web fonts can rewrap the text above the chapter after this first jump: land again once they are in,
    // unless the reader has scrolled meanwhile or the page is gone.
    document.fonts?.ready.then(() => { if (live && Math.abs(scrollY - y0) < 2 && chapterFromHash(location.hash)) sync(true) })
  }
  const onPop = () => sync(false)
  addEventListener('popstate', onPop)
  return () => {
    live = false
    removeEventListener('popstate', onPop)
    lenis?.destroy()
    lenis = null
  }
}
