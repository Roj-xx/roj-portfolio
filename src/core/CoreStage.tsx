import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import { useScrollT } from '../hooks/useScrollT'
import { useQualityTier } from '../quality'
import { useTheme } from '../theme'
import { useQuietAfterLoad } from './quietGate'
import Silhouette from './Silhouette'

const CoreScene = lazy(() => import('./CoreScene'))

/** A failed chunk load or a renderer that can't start falls back to the silhouette, not a blank page. */
class Fallback extends Component<{ onError(): void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  componentDidCatch = () => this.props.onError()
  render = () => (this.state.failed ? null : this.props.children)
}

/** The fixed stage behind the page: live scene when the device allows it, silhouette otherwise. */
export default function CoreStage() {
  const tier = useQualityTier()
  const { theme } = useTheme()
  const t = useScrollT()
  const [ready, setReady] = useState(false)
  const [lost, setLost] = useState(false)
  const onLost = useCallback(() => setLost(true), [])
  const onReady = useCallback(() => setReady(true), [])
  // Phones: the scene chunk's long task lands while the user isn't scrolling; the Silhouette covers until then.
  const quiet = useQuietAfterLoad(tier === 'lite')
  const live = tier !== 'none' && !lost
  const mounted = live && (tier !== 'lite' || quiet)
  // The scene unmounts on a tier change (full -> lite): show the silhouette again until it re-reports ready.
  useEffect(() => {
    if (!mounted) setReady(false)
  }, [mounted])
  return (
    <div
      aria-hidden
      data-testid="core-stage"
      data-core={live ? (ready ? 'ready' : 'loading') : 'off'}
      className="core-stage pointer-events-none fixed inset-0 -z-10"
    >
      {mounted && (
        <div className="core-live absolute inset-0">
          <Fallback onError={onLost}>
            <Suspense fallback={null}>
              <CoreScene tier={tier} theme={theme} t={t} onContextLost={onLost} onReady={onReady} />
            </Suspense>
          </Fallback>
        </div>
      )}
      <Silhouette hidden={live && ready} />
    </div>
  )
}
