import FlatPage from './FlatPage'
import Flight from './flight/Flight'
import { useFlightMode } from './flight/mode'

export default function App() {
  const { mode } = useFlightMode()
  return mode === 'flight' ? <Flight /> : <FlatPage />
}
