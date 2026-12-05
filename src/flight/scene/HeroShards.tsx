import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BufferAttribute, BufferGeometry, DoubleSide, type Group } from 'three'
import type { WorldPalette } from '../palette'
import { heroFit } from '../route'
import { goToStop } from '../scrollDriver'
import { fx } from '../store'
import { corePos } from './Core'
import { hover } from './Debris'
import { spawnSparks } from './Effects'
import { shared } from './Rig'
import { makeShards, writeShards } from './shards'
import { makeSigil } from './sigil'

const INTRO = 2.6 // seconds the shards take to fly in on load
const DELAY = 0.5

/** The hero object: triangles that fly in and forge the sigil, and scatter again when you leave the hero. */
export default function HeroShards({ pal }: { pal: WorldPalette }) {
  const group = useRef<Group>(null)
  const { shards, geo } = useMemo(() => {
    const shards = makeShards(makeSigil())
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(new Float32Array(shards.n * 9), 3))
    geo.setAttribute('normal', new BufferAttribute(new Float32Array(shards.n * 9), 3))
    return { shards, geo }
  }, [])
  const st = useRef({ intro: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0, last: -1 })
  useFrame((state, dt) => {
    const g = group.current
    if (!g) return
    const s = st.current
    s.intro = Math.min(1, s.intro + (state.clock.elapsedTime > DELAY ? dt / INTRO : 0))
    const asm = Math.min(s.intro, shared.hero)
    g.visible = asm > 0.001
    if (!g.visible) { s.last = -1; return }
    if (asm !== s.last) { // settled at 1 it costs nothing
      writeShards(shards, geo.attributes.position.array as Float32Array, asm, geo.attributes.normal.array as Float32Array)
      geo.attributes.position.needsUpdate = true
      geo.attributes.normal.needsUpdate = true
      geo.computeBoundingSphere()
      s.last = asm
    }
    const portrait = state.size.width / state.size.height < 0.8
    g.position.copy(corePos)
    g.scale.setScalar(1.0 * (1 - shared.hero * (1 - heroFit(portrait))))
    g.lookAt(state.camera.position) // front (+z) toward the viewer, then a slow sway
    g.rotateX(-0.25); g.rotateY(Math.sin(state.clock.elapsedTime * 0.35) * 0.5)
  })
  return (
    <group ref={group} visible={false}>
      <mesh geometry={geo} frustumCulled={false} {...hover}
        onClick={(e) => { e.stopPropagation(); fx.pulse = 1; fx.flash = 0.7; spawnSparks(corePos, pal.glow, 1.4); goToStop(1) }}>
        <meshPhysicalMaterial color={pal.core.color} side={DoubleSide} roughness={0.1} metalness={0.15} clearcoat={1}
          emissive={pal.core.emissive} emissiveIntensity={0.5} />
      </mesh>
    </group>
  )
}
