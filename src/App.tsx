import { useEffect } from 'react'
import { openBeyond } from './beyond'
import { typedRoj } from './easterEggs'
import FlatPage from './FlatPage'
import Flight from './flight/Flight'
import { useFlightMode } from './flight/mode'

export default function App() {
  const { mode, tier, ready, fail, start } = useFlightMode()
  // Typing "roj" opens the "Beyond the office" layer in both modes (not while another dialog is open).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.repeat && typedRoj(e, e.timeStamp) && !document.querySelector('[aria-modal="true"]')) openBeyond()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])
  return mode === 'flight' ? <Flight tier={tier} onReady={ready} onFail={fail} onStart={start} /> : <FlatPage />
}
