import { useEffect, useState } from 'react'
import { reducedMotion } from './reveal'

/** Percentage over the loading state: eases toward 90, jumps to 100 on ready, fades 400 ms, unmounts. */
export default function Loader({ ready }: { ready: boolean }) {
  const [pct, setPct] = useState(0)
  const [gone, setGone] = useState(false)
  const reduced = reducedMotion()
  useEffect(() => {
    if (ready || reduced) return
    const i = setInterval(() => setPct((p) => p + (90 - p) * 0.05), 100)
    return () => clearInterval(i)
  }, [ready, reduced])
  useEffect(() => {
    if (!ready) return
    const t = setTimeout(() => setGone(true), reduced ? 0 : 400)
    return () => clearTimeout(t)
  }, [ready, reduced])
  if (gone || (ready && reduced)) return null
  return <div className="loader" data-ready={ready} aria-hidden="true" style={{ pointerEvents: 'none' }}>{reduced ? '…' : `${ready ? 100 : Math.floor(pct)}%`}</div>
}
