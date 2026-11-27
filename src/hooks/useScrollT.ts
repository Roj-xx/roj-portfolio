import { useEffect } from 'react'
import { useMotionValue, type MotionValue } from 'motion/react'
import { CHAPTERS } from '../chapters'

/**
 * Chapter position t in [0, n-1] from scroll. Chapter i starts when its section top reaches the
 * viewport top; anchors are clamped to maxScroll so a short last section (which can never reach
 * the top) still gets t = n-1 exactly at max scroll.
 */
export function scrollToT(scrollY: number, sectionTops: number[], maxScroll: number): number {
  const a = sectionTops.map((t) => Math.min(t, maxScroll))
  const last = a.length - 1
  if (scrollY >= a[last]) return last
  for (let i = last - 1; i >= 0; i--) {
    if (scrollY >= a[i]) return i + (scrollY - a[i]) / (a[i + 1] - a[i])
  }
  return 0
}

/** Missing sections (null) inherit the previous top so tops stay monotonic. */
export function fillTops(raw: (number | null)[]): number[] {
  let prev = 0
  return raw.map((t) => (prev = Math.max(prev, t ?? prev)))
}

/** Scroll-derived t as a MotionValue (no re-renders); recomputed on scroll and resize. */
export function useScrollT(): MotionValue<number> {
  const t = useMotionValue(0)
  useEffect(() => {
    const update = () => {
      const tops = fillTops(
        CHAPTERS.map((c) => {
          const el = document.getElementById(c.id)
          return el ? el.getBoundingClientRect().top + scrollY : null
        }),
      )
      const max = document.documentElement.scrollHeight - innerHeight
      t.set(scrollToT(scrollY, tops, max))
    }
    update()
    addEventListener('scroll', update, { passive: true })
    addEventListener('resize', update)
    // fonts/images shifting layout change section tops without a resize
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null
    ro?.observe(document.body)
    return () => {
      ro?.disconnect()
      removeEventListener('scroll', update)
      removeEventListener('resize', update)
    }
  }, [t])
  return t
}
