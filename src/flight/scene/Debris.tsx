import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { makeBits } from './sigil'
import { Color, Euler, MathUtils, Matrix4, Quaternion, Vector3, type InstancedMesh } from 'three'
import type { WorldPalette } from '../palette'
import { frameUp, pathAt, right, STOPS } from '../route'
import { spawnSparks } from './Effects'
import { shared } from './Rig'

const { damp } = MathUtils
const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10)
export const hover = { onPointerOver: () => { document.body.style.cursor = 'pointer' }, onPointerOut: () => { document.body.style.cursor = '' } }

/** Binary bits (0s and 1s) scattered along the whole route; they streak with speed and part around a fine pointer. */
export default function Debris({ count, pal }: { count: number; pal: WorldPalette }) {
  // Two instanced meshes, 0s and 1s: bit k lives in mesh k % 2 at index k >> 1.
  const meshes = useRef<(InstancedMesh | null)[]>([])
  const bits = useMemo(() => makeBits().map((g) => g.scale(5, 5, 5)), [])
  const fine = useMemo(() => matchMedia('(pointer: fine)').matches, [])
  const d = useMemo(() => {
    const base = new Float32Array(count * 3), rot = new Float32Array(count * 3), off = new Float32Array(count * 3), s = new Float32Array(count), hid = new Float32Array(count).fill(-99)
    const p = new Vector3(), f = new Vector3(0, 0, -1)
    for (let k = 0; k < count; k++) {
      pathAt(-1 + Math.random() * (STOPS.length + 0.6), p, f) // scatter around the whole route
      const a = Math.random() * Math.PI * 2, r = 2.4 + Math.pow(Math.random(), 0.8) * 15
      p.addScaledVector(right(f), Math.cos(a) * r).addScaledVector(frameUp(f), Math.sin(a) * r * 0.75).addScaledVector(f, (Math.random() - 0.5) * 8)
      base.set([p.x, p.y, p.z], k * 3)
      rot.set([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5].map((x) => x * 1.6), k * 3)
      s[k] = 0.05 + Math.pow(Math.random(), 3) * 0.45
    }
    return { base, rot, off, s, hid }
  }, [count])
  const tmp = useMemo(() => ({ m: new Matrix4(), st: new Matrix4(), q: new Quaternion(), e: new Euler(), sc: new Vector3(1, 1, 1), hit: new Vector3(), dir: new Vector3(), zero: new Vector3(), dlt: new Vector3() }), [])
  useEffect(() => {
    const ms = meshes.current
    if (!ms[0] || !ms[1]) return
    const c = new Color()
    for (let k = 0; k < count; k++) ms[k % 2]!.setColorAt(k >> 1, c.set(pal.debris[k % pal.debris.length]))
    ms.forEach((m) => { m!.instanceColor!.needsUpdate = true })
  }, [count, pal])
  useFrame((state, dt) => {
    const ms = meshes.current
    if (!ms[0] || !ms[1]) return
    const cam = state.camera, t = state.clock.elapsedTime, now = performance.now() / 1000, f = shared.fwd
    tmp.dir.set(state.pointer.x, state.pointer.y, 0.5).unproject(cam).sub(cam.position).normalize()
    tmp.hit.copy(cam.position).addScaledVector(tmp.dir, 6 / Math.max(tmp.dir.dot(f), 1e-3))
    const k1 = Math.min(shared.speed * 0.08, 6) // speed streaks along the flight direction
    tmp.st.set(1 + k1 * f.x * f.x, k1 * f.x * f.y, k1 * f.x * f.z, 0, k1 * f.y * f.x, 1 + k1 * f.y * f.y, k1 * f.y * f.z, 0, k1 * f.z * f.x, k1 * f.z * f.y, 1 + k1 * f.z * f.z, 0, 0, 0, 0, 1)
    const { base, rot, off, s, hid } = d
    for (let k = 0; k < count; k++) {
      const j = k * 3
      tmp.dlt.set(base[j] - tmp.hit.x, base[j + 1] - tmp.hit.y, base[j + 2] - tmp.hit.z)
      const along = tmp.dlt.dot(f)
      tmp.dlt.addScaledVector(f, -along)
      const dist = tmp.dlt.length()
      const push = fine && dist < 3.2 && Math.abs(along) < 6 ? ((3.2 - dist) * 0.9) / (dist || 1) : 0
      off[j] = damp(off[j], tmp.dlt.x * push, 5, dt); off[j + 1] = damp(off[j + 1], tmp.dlt.y * push, 5, dt); off[j + 2] = damp(off[j + 2], tmp.dlt.z * push, 5, dt)
      const since = now - hid[k]
      const grow = since < 1.6 ? 0 : since < 2.8 ? smoother((since - 1.6) / 1.2) : 1
      tmp.e.set(rot[j] * t, rot[j + 1] * t, rot[j + 2] * t)
      tmp.q.setFromEuler(tmp.e)
      tmp.sc.setScalar(s[k] * grow + 1e-4)
      tmp.m.compose(tmp.zero, tmp.q, tmp.sc).premultiply(tmp.st)
      tmp.m.setPosition(base[j] + off[j], base[j + 1] + off[j + 1], base[j + 2] + off[j + 2])
      ms[k % 2]!.setMatrixAt(k >> 1, tmp.m)
    }
    ms.forEach((m) => { m!.instanceMatrix.needsUpdate = true })
  })
  return (
    <>
      {bits.map((g, b) => (
        <instancedMesh key={b} ref={(el) => { meshes.current[b] = el }} geometry={g} args={[undefined, undefined, (count + 1 - b) >> 1]} frustumCulled={false} {...hover}
          onClick={(e) => { e.stopPropagation(); if (e.instanceId == null) return; d.hid[e.instanceId * 2 + b] = performance.now() / 1000; spawnSparks(e.point) }}>
          <meshStandardMaterial flatShading metalness={0.35} roughness={0.35} />
        </instancedMesh>
      ))}
    </>
  )
}
