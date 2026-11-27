import Lenis from 'lenis'
import { chapterFromHash, type ChapterId } from './chapters'

let lenis: Lenis | null = null

function scrollTo(id: ChapterId, immediate = false) {
  if (lenis) lenis.scrollTo('#' + id, { immediate })
  else document.getElementById(id)?.scrollIntoView({ behavior: 'auto' })
}

/** Scroll to a chapter and record it in history (keys + nav clicks). */
export function goToChapter(id: ChapterId) {
  if (location.hash !== '#' + id) history.pushState(null, '', '#' + id)
  scrollTo(id)
}

/** Start Lenis (unless reduced motion), honour the initial hash and back/forward. Returns cleanup. */
export function initScroll(): () => void {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) lenis = new Lenis({ autoRaf: true })
  const sync = (immediate: boolean) => scrollTo(chapterFromHash(location.hash) ?? 'origin', immediate)
  if (chapterFromHash(location.hash)) sync(true)
  const onPop = () => sync(false)
  addEventListener('popstate', onPop)
  return () => {
    removeEventListener('popstate', onPop)
    lenis?.destroy()
    lenis = null
  }
}
