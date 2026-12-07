import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Euler, Matrix4, Quaternion, Vector3, type InstancedMesh } from 'three'
import type { WorldPalette } from '../palette'
import { frameUp, heroFit, right, STOPS } from '../route'
import { corePos } from './Core'
import { hover } from './Debris'
import { spawnSparks } from './Effects'
import { makeBits } from './sigil'
import { shared } from './Rig'

const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10)

/** The hero: a belt of clickable binary bits (0s and 1s) orbiting the Core. */
export default function Hero3D({ belt: BELT, pal }: { belt: number; pal: WorldPalette }) {
  const bits = useMemo(() => makeBits().map((g) => g.scale(5, 5, 5)), [])
  const belts = useRef<(InstancedMesh | null)[]>([]) // bit k: mesh k % 2, index k >> 1
  const d = useMemo(() => {
    const ang = new Float32Array(BELT), rad = new Float32Array(BELT), h = new Float32Array(BELT), spd = new Float32Array(BELT), s = new Float32Array(BELT), hid = new Float32Array(BELT).fill(-99)
    for (let k = 0; k < BELT; k++) {
      ang[k] = Math.random() * Math.PI * 2; rad[k] = 3.4 + Math.pow(Math.random(), 1.4) * 4.5
      h[k] = (Math.random() - 0.5) * 0.9; spd[k] = (0.25 + Math.random() * 0.25) / Math.sqrt(rad[k]); s[k] = 0.04 + Math.pow(Math.random(), 3) * 0.2
    }
    return { ang, rad, h, spd, s, hid }
  }, [BELT])
  // Tilted orbit plane: seen at an angle, so the ring reads as an ellipse with depth.
  const basis = useMemo(() => {
    const f = STOPS[0].dir, A = right(f), B = frameUp(f).multiplyScalar(0.38).addScaledVector(f, 0.92).normalize()
    return { A, B, U: frameUp(f), N: new Vector3().crossVectors(A, B).normalize() }
  }, [])
  const tmp = useMemo(() => ({ m: new Matrix4(), q: new Quaternion(), e: new Euler(), sc: new Vector3(1, 1, 1), p: new Vector3(), v: new Vector3() }), [])
  useFrame((state) => {
    const amt = smoother(shared.hero), t = state.clock.elapsedTime, now = performance.now() / 1000
    const fit = heroFit(state.size.width / state.size.height < 0.8)
    const [m0, m1] = belts.current
    if (m0 && m1) {
      m0.visible = m1.visible = amt > 0.01
      if (m0.visible) {
        for (let k = 0; k < BELT; k++) {
          const a = d.ang[k] + t * d.spd[k], since = now - d.hid[k]
          const grow = since < 1.6 ? 0 : since < 2.8 ? smoother((since - 1.6) / 1.2) : 1
          const fr = d.rad[k] * fit
          tmp.p.copy(corePos).addScaledVector(basis.A, Math.cos(a) * fr).addScaledVector(basis.B, Math.sin(a) * fr).addScaledVector(basis.N, d.h[k])
          tmp.e.set(t * 0.7 + k, t * 0.5 + k * 2, 0); tmp.q.setFromEuler(tmp.e)
          tmp.sc.setScalar(d.s[k] * amt * grow + 1e-4)
          ;(k % 2 ? m1 : m0).setMatrixAt(k >> 1, tmp.m.compose(tmp.p, tmp.q, tmp.sc))
        }
        m0.instanceMatrix.needsUpdate = m1.instanceMatrix.needsUpdate = true
      }
    }
    const copy = document.getElementById('hero')
    if (copy) { copy.style.opacity = amt.toFixed(3); copy.style.transform = `translateY(${((1 - amt) * 24).toFixed(1)}px)` }
  })
  return (
    <>
      {bits.map((g, b) => (
        <instancedMesh key={b} ref={(el) => { belts.current[b] = el }} geometry={g} args={[undefined, undefined, (BELT + 1 - b) >> 1]} frustumCulled={false} {...hover}
          onClick={(e) => { e.stopPropagation(); if (e.instanceId == null) return; d.hid[e.instanceId * 2 + b] = performance.now() / 1000; spawnSparks(e.point) }}>
          <meshStandardMaterial color={pal.belt} flatShading metalness={0.4} roughness={0.3} />
        </instancedMesh>
      ))}
    </>
  )
}
