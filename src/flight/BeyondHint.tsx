import { useEffect, useState } from 'react'
import { openBeyond, useBeyond } from '../beyond'
import { LAST } from './scrollDriver'
import { beyondHint, useFlightUI } from './store'

const KEY = 'beyond-whisper'
const IDLE_MS = 4000
const seen = () => { try { return sessionStorage.getItem(KEY) === '1' } catch { return false } }

/** At Contact, after 4 s idle, a faint line near the Core that opens the layer. Once per visit; retires once the layer was opened. The scene places it under the Core. */
export default function BeyondHint() {
  const { stop } = useFlightUI()
  const { used } = useBeyond()
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (stop !== LAST) { setShown(false); return }
    if (seen()) return
    let t: ReturnType<typeof setTimeout>
    const arm = () => {
      clearTimeout(t)
      t = setTimeout(() => { try { sessionStorage.setItem(KEY, '1') } catch { /* storage blocked */ } setShown(true) }, IDLE_MS)
    }
    const ev = ['pointerdown', 'keydown', 'wheel'] as const
    arm()
    ev.forEach((n) => addEventListener(n, arm, { passive: true }))
    return () => { clearTimeout(t); ev.forEach((n) => removeEventListener(n, arm)) }
  }, [stop])
  if (!shown || stop !== LAST || used) return null
  return (
    <button type="button" ref={(el) => { beyondHint.el = el }} className="beyond-hint mono" onClick={openBeyond} aria-haspopup="dialog">
      there&rsquo;s more of me
    </button>
  )
}
