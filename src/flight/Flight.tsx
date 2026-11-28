import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import type { QualityTier } from '../quality'
import { useTheme } from '../theme'
import './flight.css'
import { initCursor } from './cursor'
import HeroCopy from './HeroCopy'
import Hud from './Hud'
import InspectSheet from './InspectSheet'
import NavLabels from './NavLabels'
import Rail from './Rail'
import ContactPanel from './panels/ContactPanel'
import ExperiencePanel from './panels/ExperiencePanel'
import OriginPanel from './panels/OriginPanel'
import ProjectsPanel from './panels/ProjectsPanel'
import { initFlightScroll } from './scrollDriver'
import { useFlightUI } from './store'

// Lazy: three.js and the world stay out of the entry chunk.
const FlightScene = lazy(() => import('./scene/FlightScene'))

/** A failed chunk load or a renderer that can't start switches to the flat page, not a blank one. */
class Fallback extends Component<{ onError(): void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  componentDidCatch = () => this.props.onError()
  render = () => (this.state.failed ? null : this.props.children)
}

export type FlightProps = { tier: QualityTier; onReady: () => void; onFail: () => void }

export default function Flight({ tier, onReady, onFail }: FlightProps) {
  const { stop } = useFlightUI()
  const { theme } = useTheme()
  const [ready, setReady] = useState(false)
  const sceneReady = useCallback(() => { setReady(true); onReady() }, [onReady])
  useEffect(() => initFlightScroll(), [])
  useEffect(() => initCursor(), [])
  return (
    <div className="flight" data-flight={ready ? 'ready' : 'loading'}>
      <div id="stage">
        <Fallback onError={onFail}>
          <Suspense fallback={null}>
            <FlightScene tier={tier} theme={theme} onReady={sceneReady} onLost={onFail} />
          </Suspense>
        </Fallback>
      </div>
      <div className="herowrap" data-off={stop !== 0} inert={stop !== 0}>
        <HeroCopy />
      </div>
      <NavLabels />
      <Rail />
      <main id="panels">
        <OriginPanel />
        <ProjectsPanel />
        <ExperiencePanel />
        <ContactPanel />
      </main>
      <Hud />
      <InspectSheet />
      <div id="cursor" aria-hidden="true" />
      <div id="spacer" aria-hidden="true" style={{ height: '880vh' }} />
    </div>
  )
}
