import FlatPage from './FlatPage'
import Flight from './flight/Flight'
import { useFlightMode } from './flight/mode'

export default function App() {
  const { mode, tier, ready, fail, start } = useFlightMode()
  return mode === 'flight' ? <Flight tier={tier} onReady={ready} onFail={fail} onStart={start} /> : <FlatPage />
}
