import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Quaternion, Vector3, type Group, type Points } from 'three'
import type { WorldPalette } from '../palette'
import { pathAt, right } from '../route'

const UP = new Vector3(0, 1, 0)

/** Gates along the route (facing the flight), far wireframe spheres, stars. */
export default function World({ pal }: { pal: WorldPalette }) {
  const group = useRef<Group>(null)
  const stars = useRef<Points>(null)
  const items = useMemo(() => {
    const p = new Vector3(), f = new Vector3(0, 0, -1)
    const gates = [0.55, 1.45, 1.8, 2.3, 2.65, 3.35, 3.7].map((c) => {
      pathAt(c, p, f)
      const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), f)
      return { p: p.toArray(), q: q.toArray() as [number, number, number, number] }
    })
    const monos = Array.from({ length: 12 }, (_, k) => {
      pathAt(-0.6 + (k / 12) * 4.8, p, f)
      p.addScaledVector(right(f), (k % 2 ? 1 : -1) * (14 + Math.random() * 10)).addScaledVector(UP, (Math.random() - 0.5) * 10)
      return { p: p.toArray(), r: 2.5 + Math.random() * 4 }
    })
    const sp = new Float32Array(1800 * 3), v = new Vector3()
    for (let k = 0; k < 1800; k++) { v.randomDirection().multiplyScalar(70 + Math.random() * 60); sp.set([v.x, v.y, v.z], k * 3) }
    return { gates, monos, sp }
  }, [])
  useFrame((state, dt) => {
    stars.current?.position.copy(state.camera.position)
    group.current?.children.forEach((c, k) => { c.rotation.x += dt * 0.04 * ((k % 3) + 1); c.rotation.y += dt * 0.03 })
  })
  return (
    <>
      {items.gates.map((g, k) => (
        <mesh key={k} position={g.p} quaternion={g.q}>
          <torusGeometry args={[8.5, 0.025, 6, 120]} />
          <meshBasicMaterial color={pal.gate} transparent opacity={0.55} />
        </mesh>
      ))}
      <group ref={group}>
        {items.monos.map((o, k) => (
          <mesh key={k} position={o.p}>
            <icosahedronGeometry args={[o.r, 0]} />
            <meshBasicMaterial color={pal.wire} wireframe transparent opacity={0.4} />
          </mesh>
        ))}
      </group>
      <points ref={stars} visible={pal.starOpacity > 0.01}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[items.sp, 3]} /></bufferGeometry>
        <pointsMaterial size={0.35} color={pal.star} fog={false} transparent opacity={pal.starOpacity} />
      </points>
    </>
  )
}
