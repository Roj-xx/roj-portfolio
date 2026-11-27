import { useEffect } from 'react'
import { useMotionValue, type MotionValue } from 'motion/react'
import { CHAPTERS } from '../chapters'

/**
 * Chapter position t in [0, n-1] from scroll. Chapter i starts when its section top reaches the
 * viewport top; anchors are clamped to maxScroll so a short last section (which can never reach
 * the top) still gets t = n-1 exactly at max scroll.
 */
export function scrollToT(scrollY: number, _viewportH: number, sectionTops: number[], maxScroll: number): number {
  const a = sectionTops.map((t) => Math.min(t, maxScroll))
  const last = a.length - 1
  if (scrollY >= a[last]) return last
  for (let i = last - 1; i >= 0; i--) {
    if (scrollY >= a[i]) return i + (scrollY - a[i]) / (a[i + 1] - a[i])
  }
  return 0
}

/** Scroll-derived t as a MotionValue (no re-renders); recomputed on scroll and resize. */
export function useScrollT(): MotionValue<number> {
  const t = useMotionValue(0)
  useEffect(() => {
    const update = () => {
      const tops = CHAPTERS.map((c) => {
        const el = document.getElementById(c.id)
        return el ? el.getBoundingClientRect().top + scrollY : 0
      })
      const max = document.documentElement.scrollHeight - innerHeight
      t.set(scrollToT(scrollY, innerHeight, tops, max))
    }
    update()
    addEventListener('scroll', update, { passive: true })
    addEventListener('resize', update)
    return () => {
      removeEventListener('scroll', update)
      removeEventListener('resize', update)
    }
  }, [t])
  return t
}
