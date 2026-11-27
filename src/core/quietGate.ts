import { useEffect, useState } from 'react'

const EVENTS = ['scroll', 'touchstart', 'touchmove', 'wheel', 'keydown'] as const

/** Calls `cb` once, after `ms` with none of the input events; every event restarts the countdown. Returns a canceller. */
export function onQuiet(ms: number, cb: () => void, target: Window = window): () => void {
  let timer: ReturnType<typeof setTimeout>
  const stop = () => {
    clearTimeout(timer)
    EVENTS.forEach((e) => target.removeEventListener(e, restart))
  }
  const restart = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      stop()
      cb()
    }, ms)
  }
  EVENTS.forEach((e) => target.addEventListener(e, restart, { passive: true }))
  restart()
  return stop
}

/** True once the page has loaded and the user has been input-idle for 800 ms. Always false when disabled. */
export function useQuietAfterLoad(enabled: boolean): boolean {
  const [quiet, setQuiet] = useState(false)
  useEffect(() => {
    if (!enabled || quiet) return
    let cancel = () => {}
    const start = () => (cancel = onQuiet(800, () => setQuiet(true)))
    if (document.readyState === 'complete') start()
    else addEventListener('load', start, { once: true })
    return () => {
      removeEventListener('load', start)
      cancel()
    }
  }, [enabled, quiet])
  return quiet
}
