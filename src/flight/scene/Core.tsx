import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, DoubleSide, MathUtils, Vector3, type Group, type LineBasicMaterial, type Mesh, type MeshBasicMaterial, type MeshPhysicalMaterial, type PointLight, type Points, type PointsMaterial, type Sprite, type SpriteMaterial } from 'three'
import { content } from '../../content'
import type { WorldPalette } from '../palette'
import { coreSpot, frameUp, heroFit, LAST, right } from '../route'
import { goToStop } from '../scrollDriver'
import { fx, getUI, relicArrived, setUI } from '../store'
import { makeFacet } from './sigil'
import { hover } from './Debris'
import { blendOf, glowTexture, spawnSparks } from './Effects'
import { FORM_OF, makeForms } from './forms'
import { shared } from './Rig'

const { damp } = MathUtils
const clamp = (v: number, a = 0, b = 1) => MathUtils.clamp(v, a, b)
const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10)
const UP = new Vector3(0, 1, 0)

/** Where the Core is right now (world space). Relics and the comet read it. */
export const corePos = new Vector3()

const SHARDS = Math.min(content.experience.length, 6)
const stopNow = () => Math.round(clamp(shared.c, 0, LAST))

/** The Core: one shape per stop (same material), edge light, embers at the forge stop, role shards at the experience stop. */
export default function Core({ pal }: { pal: WorldPalette }) {
  const forms = useMemo(makeForms, [])
  const facet = useMemo(() => makeFacet().scale(3, 3, 3), []) // ~octahedron-sized
  const body = useRef<Group>(null)
  const formRefs = useRef<(Group | null)[]>([])
  const mats = useRef<(MeshPhysicalMaterial | null)[]>([])
  const edgeMats = useRef<(LineBasicMaterial | null)[]>([])
  const pres = useRef([1, 0, 0, 0])
  const lastForm = useRef(0)
  const light = useRef<PointLight>(null)
  const glow = useRef<Sprite>(null)
  const shock = useRef<Mesh>(null)
  const shards = useRef<(Mesh | null)[]>([])
  const embers = useRef<Points>(null)
  const emberData = useMemo(() => ({ a: new Float32Array(48 * 3), ph: Array.from({ length: 48 }, () => [Math.random() * 6.28, 1.2 + Math.random() * 1.2, Math.random()]) }), [])
  const split = useRef(0)
  const sway = useRef(0)
  const goldShock = useRef<Mesh>(null)
  const halo = useRef<Mesh>(null)
  const sats = useRef<(Mesh | null)[]>([])
  const satR = useRef(1)
  const gold = useMemo(() => new Color(pal.gold), [pal.gold])
  const pos = useMemo(() => coreSpot(0, false).add(new Vector3(0, 0, 30)), [])
  const tgt = useMemo(() => new Vector3(), [])
  useFrame((state, dt) => {
    const u = getUI(), t = state.clock.elapsedTime
    const portrait = state.size.width / state.size.height < 0.8
    const c = Math.max(shared.c, 0)
    const i = Math.min(Math.floor(c), LAST - 1), raw = clamp(c - i)
    tgt.lerpVectors(coreSpot(i, portrait), coreSpot(i + 1, portrait), smoother(raw)).addScaledVector(UP, Math.sin(raw * Math.PI) * 3)
    pos.set(damp(pos.x, tgt.x, 2.4, dt), damp(pos.y, tgt.y, 2.4, dt), damp(pos.z, tgt.z, 2.4, dt))
    const b = body.current
    if (!b) return
    fx.pulse = damp(fx.pulse, 0, 4, dt); fx.flash = damp(fx.flash, 0, 2, dt); fx.gold = damp(fx.gold, 0, 1.6, dt)
    b.position.copy(pos); b.position.y += Math.sin(t * 1.1) * 0.12
    corePos.copy(b.position)
    // Form changes: shrink the old form, grow the new one, burst of light at the swap.
    const form = FORM_OF[stopNow()]
    if (form !== lastForm.current) { lastForm.current = form; fx.pulse = 1; spawnSparks(corePos, pal.glow, 0.8) }
    split.current = damp(split.current, u.split && SHARDS > 1 && Math.abs(shared.c - 3) < 0.5 ? 1 : 0, 4, dt)
    const hero = shared.hero
    const base = (1 + fx.pulse * 0.22) * (1 + hero * 0.55) * (1 - hero * (1 - heroFit(portrait)))
    formRefs.current.forEach((g, k) => {
      if (!g) return
      pres.current[k] = damp(pres.current[k], k === form ? 1 : 0, 5, dt)
      const pr = pres.current[k]
      g.visible = pr > 0.01
      g.scale.setScalar(base * pr * (k === 0 ? 1 - hero : 1) * (k === 2 ? 1 - split.current * 0.4 : 1))
    })
    // Face the camera, then a bounded sway (never past 0.45 rad), so the sigil's letters never turn edge-on.
    sway.current += dt * (0.3 + shared.speed * 0.02)
    b.lookAt(state.camera.position)
    b.rotateY(0.45 * Math.sin(sway.current)); b.rotateX(0.12 * Math.sin(t * 0.4))
    // Light: seams breathe on the stone, edges run hot in the Forge.
    const breathe = 0.5 + 0.5 * Math.sin(t * 2.2)
    edgeMats.current.forEach((m, k) => {
      if (!m) return
      m.color.set(k === 1 ? pal.forge.edge : pal.edge).lerp(gold, Math.max(fx.gold, u.whole ? 1 : 0))
      m.opacity = pres.current[k] * (k === 0 ? 0.45 + breathe * 0.55 : k === 1 ? 0.55 + 0.45 * Math.sin(t * 5) ** 2 : 0.35)
    })
    mats.current.forEach((m) => {
      if (!m) return
      m.emissiveIntensity = (u.whole ? 0.8 : 0.35) + fx.flash * 2.5 + fx.pulse * 0.8 + fx.gold * 1.5 + hero * 0.3
      m.emissive.set(pal.core.emissive).lerp(gold, Math.max(fx.gold * 0.8, u.whole ? 0.5 : 0))
    })
    const gl = glow.current
    if (gl) {
      gl.position.copy(corePos).addScaledVector(shared.fwd, 0.5)
      gl.scale.setScalar((5 + hero * 6 + fx.flash * 6 + fx.gold * 7 + breathe * hero) * (pres.current[3] * 0.25 + 1))
      const gm = gl.material as SpriteMaterial
      gm.color.set(pal.edge).lerp(gold, Math.max(fx.gold, u.whole ? 0.7 : 0))
      gm.opacity = (0.25 + hero * 0.25 + fx.pulse * 0.2 + fx.gold * 0.4) * pal.glowOpacity
    }
    if (light.current) {
      light.current.position.copy(corePos).addScaledVector(shared.fwd, -2)
      light.current.intensity = 40 + hero * 30 + fx.flash * 120 + fx.gold * 100
      light.current.color.set(pal.edge).lerp(gold, fx.gold)
    }
    const ring = (mesh: Mesh | null, a: number, grow: number) => {
      if (!mesh) return
      mesh.visible = a > 0.03
      if (!mesh.visible) return
      mesh.position.copy(corePos); mesh.lookAt(state.camera.position)
      mesh.scale.setScalar(1 + (1 - a) * grow); (mesh.material as MeshBasicMaterial).opacity = a
    }
    ring(shock.current, fx.flash, 4.5)
    ring(goldShock.current, fx.gold, 5.5)
    // Forge embers: sparks rising and orbiting the sigil.
    const em = embers.current
    if (em) {
      em.visible = pres.current[1] > 0.05
      if (em.visible) {
        emberData.ph.forEach((ph, k) => {
          const life = (t * 0.35 + ph[2]) % 1, a = ph[0] + t * 0.8
          emberData.a.set([corePos.x + Math.cos(a) * ph[1], corePos.y - 1.2 + life * 3.4, corePos.z + Math.sin(a) * ph[1]], k * 3)
        })
        em.geometry.attributes.position.needsUpdate = true
        ;(em.material as PointsMaterial).opacity = pres.current[1]
      }
    }
    // Experience stop: one orbiting shard per role.
    const rr = right(shared.fwd), uu = frameUp(shared.fwd)
    shards.current.forEach((s, k) => {
      if (!s) return
      s.visible = split.current > 0.02
      const a = t * 0.5 + (k * Math.PI * 2) / SHARDS, r = 2.3 * split.current
      s.position.copy(corePos).addScaledVector(rr, Math.cos(a) * r).addScaledVector(uu, Math.sin(a) * r * 0.75)
      s.scale.setScalar(split.current * (u.role === k ? 0.62 : 0.4))
      s.rotation.y += dt * 1.2
    })
    // Absorbed shards orbit the Core as gold satellites until all four merge in.
    satR.current = damp(satR.current, u.whole ? 0 : 1, 2.5, dt)
    sats.current.forEach((s, k) => {
      if (!s) return
      s.visible = relicArrived[k] && satR.current > 0.02
      const a = t * 1.1 + (k * Math.PI) / 2, r = 1.9 * (1 + hero * 0.5) * satR.current
      s.position.copy(corePos).addScaledVector(rr, Math.cos(a) * r).addScaledVector(shared.fwd, Math.sin(a) * r).addScaledVector(uu, Math.sin(a * 2) * 0.3)
      s.scale.setScalar(0.16 * satR.current); s.rotation.y += dt * 3
    })
    const h = halo.current
    if (h) { h.visible = u.whole; h.position.copy(corePos); h.rotation.x = t * 0.4; h.rotation.y = t * 0.3 }
  })
  const onCore = () => {
    const stop = stopNow()
    fx.pulse = 1
    if (stop === 0) { fx.flash = 0.7; spawnSparks(corePos, pal.glow, 1.4); goToStop(1) }
    else if (stop === 3 && SHARDS > 1) setUI({ split: !getUI().split })
    else spawnSparks(corePos, pal.glow, 0.7)
  }
  const blending = blendOf(pal)
  return (
    <>
      <group ref={body} {...hover} onClick={(e) => { e.stopPropagation(); onCore() }}>
        {forms.geos.map((g, k) => (
          <group key={k} ref={(el) => { formRefs.current[k] = el }} visible={k === 0}>
            <mesh geometry={g}>
              {/* One material for every form: only the shape changes between chapters. */}
              <meshPhysicalMaterial ref={(el) => { mats.current[k] = el }} color={pal.core.color} flatShading roughness={0.1} metalness={0.15} clearcoat={1}
                emissive={pal.core.emissive} emissiveIntensity={0.35} transmission={pal.core.transmission} thickness={pal.core.thickness} />
            </mesh>
            <lineSegments geometry={forms.edges[k]} scale={1.005}>
              <lineBasicMaterial ref={(el) => { edgeMats.current[k] = el }} color={pal.edge} transparent opacity={0.6} fog={false} />
            </lineSegments>
          </group>
        ))}
      </group>
      <sprite ref={glow}>
        <spriteMaterial map={glowTexture} transparent depthWrite={false} blending={blending} fog={false} />
      </sprite>
      <points ref={embers} frustumCulled={false} visible={false}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[emberData.a, 3]} /></bufferGeometry>
        <pointsMaterial size={0.22} map={glowTexture} color={pal.forge.ember} transparent depthWrite={false} fog={false} blending={blending} />
      </points>
      {Array.from({ length: SHARDS }, (_, k) => (
        <mesh key={k} ref={(el) => { shards.current[k] = el }} visible={false} {...hover} onClick={(e) => { e.stopPropagation(); setUI({ role: k }); fx.pulse = 0.5 }}>
          <primitive object={facet} attach="geometry" />
          <meshPhysicalMaterial color={pal.shard.color} flatShading roughness={0.15} clearcoat={1} emissive={pal.shard.emissive} emissiveIntensity={0.6} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} ref={(el) => { sats.current[k] = el }} visible={false}>
          <primitive object={facet} attach="geometry" />
          <meshBasicMaterial color={pal.gold} fog={false} />
        </mesh>
      ))}
      <mesh ref={goldShock} visible={false}>
        <ringGeometry args={[1.3, 1.322, 96]} />
        <meshBasicMaterial color={pal.gold} transparent side={DoubleSide} depthWrite={false} fog={false} blending={blending} />
      </mesh>
      <mesh ref={halo} visible={false}>
        <torusGeometry args={[2.1, 0.02, 6, 120]} />
        <meshBasicMaterial color={pal.gold} transparent opacity={0.8} fog={false} />
      </mesh>
      <mesh ref={shock} visible={false}>
        <ringGeometry args={[1.3, 1.318, 96]} />
        <meshBasicMaterial color={pal.glow} transparent side={DoubleSide} depthWrite={false} fog={false} blending={blending} />
      </mesh>
      <pointLight ref={light} color={pal.edge} intensity={40} distance={16} />
    </>
  )
}
