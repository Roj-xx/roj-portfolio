import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from './reveal'
import { useFlightUI } from './store'

const INPUTS = ['keydown', 'wheel', 'pointerdown', 'touchstart'] as const

/** A copper shard sweeps across on every stop change the visitor causes; one element, re-keyed so a new change restarts it.
 *  Armed only by the visitor's own first input, so a deep link (stop set after mount by the scroll driver/warp) never plays. */
export default function Wipe() {
  const { stop } = useFlightUI()
  const prev = useRef(stop)
  const armed = useRef(false)
  const [run, setRun] = useState(0)
  useEffect(() => {
    const arm = () => { armed.current = true }
    INPUTS.forEach((e) => window.addEventListener(e, arm, { capture: true, passive: true }))
    return () => INPUTS.forEach((e) => window.removeEventListener(e, arm, { capture: true }))
  }, [])
  useEffect(() => {
    if (prev.current === stop) return
    prev.current = stop
    if (armed.current && !reducedMotion()) setRun((n) => n + 1)
  }, [stop])
  useEffect(() => {
    if (!run) return
    const t = setTimeout(() => setRun(0), 700)
    return () => clearTimeout(t)
  }, [run])
  return run ? <div key={run} className="wipe" data-wipe="play" aria-hidden="true" style={{ pointerEvents: 'none' }} /> : null
}
