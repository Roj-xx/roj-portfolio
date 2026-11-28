import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { QualityTier } from '../../quality'
import type { Theme } from '../../theme'
import { palette } from '../palette'
import Core from './Core'
import Debris from './Debris'
import { Comet, Sparks } from './Effects'
import Hero3D from './Hero3D'
import PanelDriver from './PanelDriver'
import Relics from './Relics'
import Rig from './Rig'
import World from './World'

export type FlightSceneProps = { tier: QualityTier; theme: Theme; onReady(): void; onLost(): void }

/** Calls onReady once the first frame has been drawn. */
function FirstFrame({ onReady }: { onReady(): void }) {
  const done = useRef(false)
  useFrame(() => {
    if (done.current) return
    done.current = true
    requestAnimationFrame(() => onReady()) // the frame this callback runs in has been rendered by then
  })
  return null
}

// The THREE.Clock deprecation warning in the console comes from @react-three/fiber 9.8.2 itself; nothing to fix here.
export default function FlightScene({ tier, theme, onReady, onLost }: FlightSceneProps) {
  const lite = tier !== 'full' // lite, and static forced into flight, get the cheap settings
  const pal = palette(theme)
  const cleanup = useRef<() => void>(() => {})
  useEffect(() => () => cleanup.current(), [])
  return (
    <Canvas
      className="flight-canvas"
      style={{ position: 'absolute', inset: 0 }}
      dpr={lite ? [1, 1.5] : [1, 2]}
      camera={{ fov: 55, position: [0, 0, 120], near: 0.1, far: 260 }}
      gl={{ antialias: !lite, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        let alive = true
        // R3F forces a context loss itself when it unmounts; only a real loss should switch to flat.
        const lost = () => alive && onLost()
        gl.domElement.addEventListener('webglcontextlost', lost)
        cleanup.current = () => {
          alive = false
          gl.domElement.removeEventListener('webglcontextlost', lost)
        }
      }}
    >
      <color attach="background" args={[pal.bg]} />
      <fogExp2 attach="fog" args={[pal.fog, 0.03]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[5, 8, 6]} intensity={1.6} color="#e9e2ff" />
      <Rig />
      <World pal={pal} />
      <Debris count={lite ? 120 : 420} pal={pal} />
      <Sparks pal={pal} />
      <Comet pal={pal} />
      <Core pal={pal} />
      <Hero3D belt={lite ? 45 : 80} pal={pal} />
      <Relics pal={pal} />
      <PanelDriver />
      <FirstFrame onReady={onReady} />
    </Canvas>
  )
}
