import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import Silhouette from '../core/Silhouette'
import type { QualityTier } from '../quality'
import { useTheme } from '../theme'
import './flight.css'
import { initCursor } from './cursor'
import HeroCopy from './HeroCopy'
import Hud from './Hud'
import Loader from './Loader'
import InspectSheet from './InspectSheet'
import NavLabels from './NavLabels'
import Rail from './Rail'
import Wipe from './Wipe'
import BeyondHint from './BeyondHint'
import BeyondLayer from '../components/BeyondLayer'
import ContactPanel from './panels/ContactPanel'
import ExperiencePanel from './panels/ExperiencePanel'
import HonoursPanel from './panels/HonoursPanel'
import OriginPanel from './panels/OriginPanel'
import ProjectsPanel from './panels/ProjectsPanel'
import { goToStop, initFlightScroll, lockScroll, SEGS } from './scrollDriver'
import { totalScreens } from './scrollMap'
import { getUI, panelEls, setUI, useFlightUI } from './store'
import { content } from '../content'

/** Where the 3D Core sits at the hero (centred), so the loading silhouette hands over without a jump. */
const heroCore = (w: number, h: number) => ({ x: w / 2, y: h * 0.51, r: Math.min(h * 0.2, w * 0.18) })
/** The flight hero sigil faces the viewer: the silhouette is unposed, scaled to its 3D span. */
const HERO_SIGIL = 'scale(0.47)'

// Lazy: three.js and the world stay out of the entry chunk.
const FlightScene = lazy(() => import('./scene/FlightScene'))

/** A failed chunk load or a renderer that can't start switches to the flat page, not a blank one. */
class Fallback extends Component<{ onError(): void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  componentDidCatch = () => this.props.onError()
  render = () => (this.state.failed ? null : this.props.children)
}

export type FlightProps = { tier: QualityTier; onReady?: () => void; onFail: () => void; onStart?: () => void }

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
  const sceneReady = useCallback(() => { setReady(true); onReady?.() }, [onReady])
  useEffect(() => {
    const stopScroll = initFlightScroll()
    return () => {
      // A fallback to flat mid-inspect must not leave the flat page scroll-locked.
      setUI({ inspect: null })
      lockScroll(false)
      stopScroll()
      document.body.style.cursor = '' // a fallback mid-hover must not leave the pointer cursor on the flat page
    }
  }, [])
  useEffect(() => initCursor(), [])
  return (
    <div className="flight" data-flight={ready ? 'ready' : 'loading'} data-flight-theme={theme}>
      {/* The world is decorative for assistive tech: rail, nav labels and panels carry every action. */}
      <div id="stage" aria-hidden="true">
        <Silhouette hidden={ready} at={heroCore} transform={HERO_SIGIL} />
        <Fallback onError={onFail}>
          <Suspense fallback={null}>
            {afterPaint && <FlightScene tier={tier} theme={theme} onReady={sceneReady} onLost={onFail} />}
          </Suspense>
        </Fallback>
      </div>
      {/* Everything behind the inspect sheet goes inert while it is open. */}
      <div className="behind" inert={inspect != null}>
        {/* Panels are inert until their stop: fly to the current chapter (Origin from the hero); its panel takes focus on arrival. */}
        <a
          href="#origin"
          onClick={(e) => { e.preventDefault(); const s = getUI().stop; if (s) panelEls[s - 1]?.focus({ preventScroll: true }); else goToStop(1) }}
          className="skip fixed left-3 top-3 z-[60] -translate-y-[150%] rounded bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus-visible:translate-y-0 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          Skip to content
        </a>
        <header className="herowrap" data-off={stop !== 0} inert={stop !== 0}>
          <HeroCopy />
        </header>
        <NavLabels />
        <BeyondHint />
        <Rail />
        <main id="panels">
          {/* The page's one h1: in main (axe: content inside a landmark), outside the hero header (inert once the flight leaves it). The flat page's h1 is in chapters/Origin. */}
          <h1 className="sr-only">{content.name}</h1>
          <OriginPanel />
          <ProjectsPanel />
          <ExperiencePanel />
          <HonoursPanel />
          <ContactPanel />
        </main>
        <Hud />
      </div>
      <InspectSheet />
      <BeyondLayer />
      <Loader ready={ready} />
      <Wipe />
      <div id="cursor" aria-hidden="true"><span className="cursor-frame"><i /></span><span className="cursor-tip"><i /></span></div>
      <div id="spacer" aria-hidden="true" style={{ height: `${(totalScreens(SEGS) + 1) * 100}vh` }} />
    </div>
  )
}
