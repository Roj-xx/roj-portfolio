import '../../threeConsole' // must run before any Canvas creates R3F's THREE.Clock
import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import type { QualityTier } from '../../quality'
import type { Theme } from '../../theme'
import { mixPalette, palette } from '../palette'
import Core from './Core'
import Debris from './Debris'
import { Comet, Sparks } from './Effects'
import Hero3D from './Hero3D'
import HeroShards from './HeroShards'
import InkRoute from './InkRoute'
import PanelDriver from './PanelDriver'
import Relics from './Relics'
import Rig from './Rig'
import World from './World'

export type FlightSceneProps = { tier: QualityTier; theme: Theme; onReady(): void; onLost(): void }

// Module constants: a theme change re-renders this component, and fresh literals must never touch the camera or renderer.
const CAMERA = { fov: 55, position: [0, 0, 120] as [number, number, number], near: 0.1, far: 260 }
const DPR_LITE: [number, number] = [1, 1.5], DPR_FULL: [number, number] = [1, 2]
const GL_LITE = { antialias: false, powerPreference: 'high-performance' as const }, GL_FULL = { ...GL_LITE, antialias: true }
const FADE = 0.6 // seconds

/** The world palette, crossfaded over FADE s on a theme change (instant under reduced motion). */
function useFadedPalette(theme: Theme) {
  const [shown, setShown] = useState(() => palette(theme))
  const fade = useRef({ from: shown, to: shown, t: 1 })
  const f = fade.current
  if (f.to !== palette(theme)) {
    // Start from what is on screen, so a toggle mid-fade doesn't jump.
    f.from = shown; f.to = palette(theme); f.t = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0
  }
  useFrame((_, dt) => {
    if (f.t >= 1) { if (shown !== f.to) setShown(f.to); return }
    f.t = Math.min(1, f.t + dt / FADE)
    setShown(mixPalette(f.from, f.to, f.t))
  })
  return shown
}

/** Everything that reads the palette. Lives inside the Canvas so the fade re-renders only this subtree. */
function Themed({ theme, lite }: { theme: Theme; lite: boolean }) {
  const pal = useFadedPalette(theme)
  return (
    <>
      <color attach="background" args={[pal.bg]} />
      <fogExp2 attach="fog" args={[pal.fog, 0.03]} />
      <ambientLight intensity={pal.ambient} />
      <directionalLight position={[5, 8, 6]} intensity={1.6} color={pal.sun} />
      <World pal={pal} lite={lite} />
      <Debris count={lite ? 120 : 420} pal={pal} />
      <Sparks pal={pal} />
      <Comet pal={pal} />
      <Core pal={pal} />
      <HeroShards pal={pal} />
      <Hero3D belt={lite ? 45 : 80} pal={pal} />
      <Relics pal={pal} />
      <InkRoute pal={pal} lite={lite} />
    </>
  )
}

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

export default function FlightScene({ tier, theme, onReady, onLost }: FlightSceneProps) {
  const lite = tier !== 'full' // lite, and static forced into flight, get the cheap settings
  const cleanup = useRef<() => void>(() => {})
  useEffect(() => () => cleanup.current(), [])
  return (
    <Canvas
      className="flight-canvas"
      style={{ position: 'absolute', inset: 0 }}
      dpr={lite ? DPR_LITE : DPR_FULL}
      camera={CAMERA}
      gl={lite ? GL_LITE : GL_FULL}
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
      <Rig />
      <Themed theme={theme} lite={lite} />
      <PanelDriver />
      <FirstFrame onReady={onReady} />
    </Canvas>
  )
}
