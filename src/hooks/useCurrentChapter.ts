import { useEffect, useState } from 'react'
import { CHAPTERS, chapterFromHash, type ChapterId } from '../chapters'

const last = CHAPTERS[CHAPTERS.length - 1].id
const atBottom = () => scrollY + innerHeight >= document.documentElement.scrollHeight - 2 && scrollY > 0

export function useCurrentChapter(): ChapterId {
  const [current, setCurrent] = useState<ChapterId>(() => chapterFromHash(location.hash) ?? 'origin')
  useEffect(() => {
    let mid: ChapterId | null = null
    const apply = () => {
      if (atBottom()) setCurrent(last)
      else if (mid) setCurrent(mid)
    }
    // A thin band at mid-viewport: the section crossing it is current.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting && CHAPTERS.some((c) => c.id === e.target.id)) mid = e.target.id as ChapterId
        apply()
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    document.querySelectorAll('section[id]').forEach((s) => io.observe(s))
    // A short last section never reaches the mid-line; the page bottom marks it current.
    addEventListener('scroll', apply, { passive: true })
    return () => {
      io.disconnect()
      removeEventListener('scroll', apply)
    }
  }, [])
  return current
}
