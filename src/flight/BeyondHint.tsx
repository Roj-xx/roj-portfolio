import { useEffect, useState } from 'react'
import { openBeyond } from '../beyond'
import { LAST } from './scrollDriver'
import { beyondHint, useFlightUI } from './store'

const KEY = 'beyond-whisper'
const IDLE_MS = 4000
const seen = () => { try { return sessionStorage.getItem(KEY) === '1' } catch { return false } }

/** At Contact, a faint line near the Core opens the layer. First visit: it fades in after 4 s at Contact. Later visits: it is there at once, without the fade (the button is the keyboard opener, so it is never withheld). The scene places it under the Core. */
export default function BeyondHint() {
  const { stop } = useFlightUI()
  const [shown, setShown] = useState(false)
  const [fade, setFade] = useState(true)
  useEffect(() => {
    if (stop !== LAST) { setShown(false); return }
    if (seen()) { setFade(false); setShown(true); return }
    const t = setTimeout(() => {
      try { sessionStorage.setItem(KEY, '1') } catch { /* storage blocked */ }
      setFade(true); setShown(true)
    }, IDLE_MS)
    return () => clearTimeout(t)
  }, [stop])
  if (!shown || stop !== LAST) return null
  return (
    <button type="button" ref={(el) => { beyondHint.el = el }} className={'beyond-hint mono' + (fade ? '' : ' still')} onClick={openBeyond} aria-haspopup="dialog">
      there&rsquo;s more of me
    </button>
  )
}
