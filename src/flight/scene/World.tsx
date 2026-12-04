import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Quaternion, Vector3, type Points } from 'three'
import type { WorldPalette } from '../palette'
import { pathAt } from '../route'

/** Pure scene data: gate rings along the route and a shell of copper motes. */
export function worldItems(lite = false): { gates: { p: number[]; q: number[] }[]; motes: Float32Array } {
  const p = new Vector3(), f = new Vector3(0, 0, -1)
  const gates = [0.55, 1.45, 1.8, 2.3, 2.65, 3.35, 3.7].map((c) => {
    pathAt(c, p, f)
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), f)
    return { p: p.toArray(), q: q.toArray() as number[] }
  })
  const n = lite ? 250 : 600, motes = new Float32Array(n * 3), v = new Vector3()
  for (let k = 0; k < n; k++) { v.randomDirection().multiplyScalar(70 + Math.random() * 60); motes.set([v.x, v.y, v.z], k * 3) }
  return { gates, motes }
}

/** Gates along the route (facing the flight) and a field of small copper motes. */
export default function World({ pal, lite = false }: { pal: WorldPalette; lite?: boolean }) {
  const motes = useRef<Points>(null)
  const items = useMemo(() => worldItems(lite), [lite])
  useFrame((state) => { motes.current?.position.copy(state.camera.position) })
  return (
    <>
      {items.gates.map((g, k) => (
        <mesh key={k} position={g.p as [number, number, number]} quaternion={g.q as [number, number, number, number]}>
          <torusGeometry args={[8.5, 0.025, 6, 120]} />
          <meshBasicMaterial color={pal.gate} transparent opacity={0.55} />
        </mesh>
      ))}
      <points ref={motes} visible={pal.starOpacity > 0.01}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[items.motes, 3]} /></bufferGeometry>
        <pointsMaterial size={0.18} color={pal.star} fog={false} transparent opacity={pal.starOpacity} />
      </points>
    </>
  )
}
