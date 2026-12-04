import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from './reveal'
import { useFlightUI } from './store'

/** A copper shard sweeps across on every stop change; one element, re-keyed so a new change restarts it. */
export default function Wipe() {
  const { stop } = useFlightUI()
  const prev = useRef(stop) // first render: no sweep, so deep links do not replay
  const [run, setRun] = useState(0)
  useEffect(() => {
    if (prev.current === stop) return
    prev.current = stop
    if (reducedMotion()) return
    setRun((n) => n + 1)
  }, [stop])
  useEffect(() => {
    if (!run) return
    const t = setTimeout(() => setRun(0), 700)
    return () => clearTimeout(t)
  }, [run])
  return run ? <div key={run} className="wipe" data-wipe="play" aria-hidden="true" style={{ pointerEvents: 'none' }} /> : null
}
