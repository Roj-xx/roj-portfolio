import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, CanvasTexture, MathUtils, NormalBlending, Vector3, type BufferGeometry, type Mesh, type NormalOrGLBufferAttributes, type Points, type PointsMaterial } from 'three'
import type { WorldPalette } from '../palette'
import { CAM_GAP, pathAt } from '../route'
import { fx } from '../store'

const clamp = (v: number) => MathUtils.clamp(v, 0, 1)
const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10)
const UP = new Vector3(0, 1, 0)

export const blendOf = (p: WorldPalette) => (p.additive ? AdditiveBlending : NormalBlending)

export const glowTexture = (() => {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.25, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r; g.fillRect(0, 0, 128, 128)
  return new CanvasTexture(c)
})()

// ---- Sparks: bursts for debris, relics, form changes ----
const BURSTS = 6, SP = 32
let spawn: (p: Vector3, color?: string, power?: number) => void = () => {}
/** Fire a burst of sparks at `p` (palette glow colour by default). No-op until the scene mounts. */
export const spawnSparks = (p: Vector3, color?: string, power?: number) => spawn(p, color, power)

export function Sparks({ pal }: { pal: WorldPalette }) {
  const refs = useRef<(Points<BufferGeometry<NormalOrGLBufferAttributes>> | null)[]>([])
  const mats = useRef<(PointsMaterial | null)[]>([])
  const data = useMemo(() => Array.from({ length: BURSTS }, () => ({ pos: new Float32Array(SP * 3), vel: new Float32Array(SP * 3), t: 9 })), [])
  useEffect(() => {
    spawn = (p, color = pal.glow, power = 1) => {
      let bi = 0
      data.forEach((x, i) => { if (x.t > data[bi].t) bi = i })
      const b = data[bi], dir = new Vector3()
      for (let k = 0; k < SP; k++) {
        b.pos.set([p.x, p.y, p.z], k * 3)
        dir.randomDirection().multiplyScalar((2 + Math.random() * 5) * power)
        b.vel.set([dir.x, dir.y, dir.z], k * 3)
      }
      b.t = 0
      mats.current[bi]?.color.set(color)
    }
    return () => { spawn = () => {} }
  }, [data, pal.glow])
  useFrame((_, dt) => {
    data.forEach((b, i) => {
      const pts = refs.current[i], mat = mats.current[i]
      if (!pts || !mat) return
      pts.visible = b.t < 1
      if (b.t >= 1) return
      b.t += dt * 0.9
      for (let k = 0; k < SP * 3; k++) { b.pos[k] += b.vel[k] * dt; b.vel[k] *= 0.93 }
      pts.geometry.attributes.position.needsUpdate = true
      mat.opacity = 1 - b.t
    })
  })
  return (
    <>
      {data.map((b, i) => (
        <points key={i} ref={(el) => { refs.current[i] = el }} frustumCulled={false} visible={false}>
          <bufferGeometry><bufferAttribute attach="attributes-position" args={[b.pos, 3]} /></bufferGeometry>
          <pointsMaterial ref={(el) => { mats.current[i] = el }} size={0.32} color={pal.glow} map={glowTexture} transparent depthWrite={false} fog={false} blending={blendOf(pal)} />
        </points>
      ))}
    </>
  )
}

// ---- Comet: a light that shoots from a clicked skill down the route toward the Forge ----
export function Comet({ pal }: { pal: WorldPalette }) {
  const heads = useRef<(Mesh | null)[]>([])
  const hist = useMemo(() => Array.from({ length: 10 }, () => new Vector3()), [])
  const p = useMemo(() => new Vector3(), []), f = useMemo(() => new Vector3(0, 0, -1), [])
  useFrame((_, dt) => {
    const on = fx.comet >= 0
    heads.current.forEach((h) => { if (h) h.visible = on })
    if (!on) return
    fx.comet += dt / 1.6
    pathAt(1 + smoother(clamp(fx.comet)) * 1.05, p, f)
    p.addScaledVector(f, CAM_GAP).addScaledVector(UP, -1.2 + Math.sin(fx.comet * Math.PI) * 1.5)
    if (fx.comet < 0.02) hist.forEach((h) => h.copy(p))
    for (let k = hist.length - 1; k > 0; k--) hist[k].lerp(hist[k - 1], 0.55)
    hist[0].copy(p)
    heads.current.forEach((h, k) => { if (h) { h.position.copy(hist[k]); h.scale.setScalar((1 - k / hist.length) * (1 - clamp((fx.comet - 0.85) / 0.15))) } })
    if (fx.comet > 1) fx.comet = -1
  })
  return (
    <>
      {hist.map((_, k) => (
        <mesh key={k} ref={(el) => { heads.current[k] = el }} visible={false}>
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshBasicMaterial color={k === 0 ? pal.comet.head : pal.comet.trail} transparent opacity={1 - k / 10} fog={false} />
        </mesh>
      ))}
    </>
  )
}
