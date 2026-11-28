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
import { dock } from './dock'
import { initFlightScroll, lockScroll } from './scrollDriver'
import { setUI, useFlightUI } from './store'

// Lazy: three.js and the world stay out of the entry chunk.
const FlightScene = lazy(() => import('./scene/FlightScene'))

/** A failed chunk load or a renderer that can't start switches to the flat page, not a blank one. */
class Fallback extends Component<{ onError(): void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  componentDidCatch = () => this.props.onError()
  render = () => (this.state.failed ? null : this.props.children)
}

export type FlightProps = { tier: QualityTier; onReady: () => void; onFail: () => void; onStart?: () => void }

export default function Flight({ tier, onReady, onFail, onStart }: FlightProps) {
  const { stop, inspect } = useFlightUI()
  const { theme } = useTheme()
  const [ready, setReady] = useState(false)
  // Start the 3D chunk once the page has loaded (hero title painted), so it never counts toward LCP.
  const [afterPaint, setAfterPaint] = useState(false)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined
    const go = () => { clearTimeout(t); window.removeEventListener('load', go); setAfterPaint(true); onStart?.() }
    if (document.readyState === 'complete') { go(); return }
    window.addEventListener('load', go)
    t = setTimeout(go, 3000) // a stalled subresource must not hold the world back
    return () => { clearTimeout(t); window.removeEventListener('load', go) }
  }, [onStart])
  const sceneReady = useCallback(() => { setReady(true); onReady() }, [onReady])
  useEffect(() => {
    const stopScroll = initFlightScroll()
    return () => {
      // A fallback to flat mid-inspect must not leave the flat page scroll-locked.
      dock.on = false
      setUI({ inspect: null })
      lockScroll(false)
      stopScroll()
    }
  }, [])
  useEffect(() => initCursor(), [])
  return (
    <div className="flight" data-flight={ready ? 'ready' : 'loading'} data-flight-theme={theme}>
      {/* The world is decorative for assistive tech: rail, nav labels and panels carry every action. */}
      <div id="stage" aria-hidden="true">
        <Fallback onError={onFail}>
          <Suspense fallback={null}>
            {afterPaint && <FlightScene tier={tier} theme={theme} onReady={sceneReady} onLost={onFail} />}
          </Suspense>
        </Fallback>
      </div>
      {/* Everything behind the inspect sheet goes inert while it is open. */}
      <div className="behind" inert={inspect != null}>
        <header className="herowrap" data-off={stop !== 0} inert={stop !== 0}>
          <HeroCopy />
        </header>
        <NavLabels />
        <Rail />
        <main id="panels">
          <OriginPanel />
          <ProjectsPanel />
          <ExperiencePanel />
          <ContactPanel />
        </main>
        <Hud />
      </div>
      <InspectSheet />
      <div id="cursor" aria-hidden="true" />
      <div id="spacer" aria-hidden="true" style={{ height: '880vh' }} />
    </div>
  )
}
