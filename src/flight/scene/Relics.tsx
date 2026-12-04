import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Vector3, type Group, type Mesh } from 'three'
import type { WorldPalette } from '../palette'
import { arriveRelic, collectRelic, relicFx } from '../relics'
import { CAM_GAP, local } from '../route'
import { getUI } from '../store'
import { corePos } from './Core'
import { hover } from './Debris'
import { blendOf, glowTexture, spawnSparks } from './Effects'
import { makeFacet } from './sigil'

const SPOTS = [[-1.5, -3.7], [-7.2, 3.0], [7.0, -3.5], [1.2, 3.9]] as const
const UP = new Vector3(0, 1, 0)
const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10)

/** One hidden shard per chapter. Click: it flies into the Core. The rules live in ../relics. */
export default function Relics({ pal }: { pal: WorldPalette }) {
  const refs = useRef<(Group | null)[]>([])
  const facet = useMemo(() => makeFacet(), [])
  const trails = useRef<(Mesh | null)[][]>([[], [], [], []])
  const hist = useMemo(() => Array.from({ length: 4 }, () => Array.from({ length: 9 }, () => new Vector3())), [])
  const fly = useRef([0, 0, 0, 0])
  const p = useMemo(() => new Vector3(), [])
  useEffect(() => {
    relicFx.spark = (at, _g, power, white) => spawnSparks(new Vector3(at.x, at.y, at.z), white ? '#ffffff' : pal.gold, power)
    relicFx.corePos = () => corePos
    if (!import.meta.env.DEV) return
    const w = window as unknown as { __flightTest?: unknown }
    w.__flightTest = { collect: (k: number) => collectRelic(k, refs.current[k]?.position ?? corePos) }
    return () => { delete w.__flightTest }
  }, [pal.gold])
  useFrame((state, dt) => {
    const u = getUI(), t = state.clock.elapsedTime, pt = state.size.width / state.size.height < 0.8
    refs.current.forEach((g, k) => {
      if (!g) return
      const [x, y] = SPOTS[k]
      p.copy(local(k < 3 ? k + 1 : k + 2, pt ? x * 0.35 : x, pt ? y * 1.3 : y, CAM_GAP + 2))
      const tr = trails.current[k], hs = hist[k]
      if (!u.found[k]) {
        g.visible = true; g.position.copy(p); g.position.y += Math.sin(t * 2 + k) * 0.15
        g.scale.setScalar(1 + Math.sin(t * 4 + k) * 0.12); g.rotation.y += dt * 1.5
        hs.forEach((h) => h.copy(g.position)); tr.forEach((m) => { if (m) m.visible = false })
        return
      }
      if (fly.current[k] >= 1) { g.visible = false; tr.forEach((m) => { if (m) m.visible = false }); return }
      fly.current[k] = Math.min(1, fly.current[k] + dt * 0.85)
      const e = smoother(fly.current[k])
      g.position.lerpVectors(p, corePos, e).addScaledVector(UP, Math.sin(e * Math.PI) * 2.5)
      g.scale.setScalar(1.4 - e * 0.9); g.rotation.y += dt * 12
      for (let j = hs.length - 1; j > 0; j--) hs[j].lerp(hs[j - 1], 0.5)
      hs[0].copy(g.position)
      tr.forEach((m, j) => { if (m) { m.visible = true; m.position.copy(hs[j]); m.scale.setScalar(1 - j / hs.length) } })
      if (fly.current[k] >= 1) arriveRelic(k)
    })
  })
  const blending = blendOf(pal)
  return (
    <>
      {SPOTS.map((_, k) => (
        <group key={k}>
          <group ref={(el) => { refs.current[k] = el }} {...hover} onClick={(e) => { e.stopPropagation(); collectRelic(k, refs.current[k]!.position.clone()) }}>
            <mesh geometry={facet} scale={1.3}><meshBasicMaterial color={pal.gold} fog={false} /></mesh>
            <sprite scale={1.5}><spriteMaterial map={glowTexture} color={pal.gold} transparent opacity={0.55 * pal.glowOpacity} depthWrite={false} fog={false} blending={blending} /></sprite>
          </group>
          {hist[k].map((_, j) => (
            <mesh key={j} ref={(el) => { trails.current[k][j] = el }} visible={false}>
              <sphereGeometry args={[0.1, 8, 8]} />
              <meshBasicMaterial color={pal.gold} transparent opacity={0.9 - j * 0.09} fog={false} blending={blending} depthWrite={false} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  )
}
