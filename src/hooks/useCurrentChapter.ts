import { useEffect, useState } from 'react'
import { chapterFromHash, type ChapterId } from '../chapters'

export function useCurrentChapter(): ChapterId {
  const [current, setCurrent] = useState<ChapterId>(() => chapterFromHash(location.hash) ?? 'origin')
  useEffect(() => {
    // A thin band at mid-viewport: the section crossing it is current.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(e.target.id as ChapterId)
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    document.querySelectorAll('section[id]').forEach((s) => io.observe(s))
    return () => io.disconnect()
  }, [])
  return current
}
