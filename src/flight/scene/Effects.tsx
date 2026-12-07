import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, CanvasTexture, NormalBlending, Vector3, type BufferGeometry, type NormalOrGLBufferAttributes, type Points, type PointsMaterial } from 'three'
import type { WorldPalette } from '../palette'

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

