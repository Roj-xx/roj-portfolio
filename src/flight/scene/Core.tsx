import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, DoubleSide, MathUtils, MeshPhysicalMaterial, Vector3, type Group, type Mesh, type MeshBasicMaterial, type PointLight, type Points, type PointsMaterial, type Sprite, type SpriteMaterial } from 'three'
import { getBeyond, openBeyond } from '../../beyond'
import { content } from '../../content'
import { FORM_OF, XP_CELLS, type FormId } from '../formLayouts'
import { blendInto, litCells, newPose, poseAt, xpFill } from '../formMorph'
import type { WorldPalette } from '../palette'
import { reducedMotion } from '../reveal'
import { coreFit, coreSpot, heroFit, LAST, portraitCore } from '../route'
import { goToStop } from '../scrollDriver'
import { beyondHint, fx, getUI, relicArrived, scroll, setUI } from '../store'
import { makeFacet } from './sigil'
import { hover } from './Debris'
import { blendOf, glowTexture, spawnSparks } from './Effects'
import { makeParts } from './forms'
import { shared } from './Rig'

const { damp } = MathUtils
const clamp = (v: number, a = 0, b = 1) => MathUtils.clamp(v, a, b)
const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10)
const UP = new Vector3(0, 1, 0)
const hv = new Vector3()
/** The camera's right and up (scratch, refreshed once per frame). */
const RR = new Vector3(), UU = new Vector3()
/** How much of form f is showing while stop form `fa` blends into `fb` by m. */
const weightOf = (fa: FormId, fb: FormId, m: number, f: FormId) => (fa === f ? 1 - m : 0) + (fb === f ? m : 0)

/** Where the Core is right now (world space). Relics and the comet read it. */
export const corePos = new Vector3()

const SHARDS = Math.min(content.experience.length, 6)
const stopNow = () => Math.round(clamp(shared.c, 0, LAST))
/** Sigil units (the mark spans about ±2) to the Core's size. */
const SCALE = 0.65
/** How far, in sigil units, a part flies out at the middle of a form change: reads as breaking apart, stays clear of the rail and panel. */
const SCATTER = 0.8
/** Each part's place in the XP bar's fill order, or -1. */
const CELL_RANK = Array.from({ length: 24 }, (_, k) => XP_CELLS.indexOf(k))

/** The Core: the sigil's 24 parts, breaking apart and re-forming into each stop's form as you scroll; embers at the forge stop, role shards at the experience stop. */
export default function Core({ pal }: { pal: WorldPalette }) {
  const parts = useMemo(makeParts, [])
  // One material for all 24 parts: only the arrangement changes between chapters.
  const mat = useMemo(() => new MeshPhysicalMaterial({ roughness: 0.1, metalness: 0.15, clearcoat: 1 }), [])
  // ...except the XP bar's cells: dark while empty, opaque gold once filled.
  const goldMat = useMemo(() => new MeshPhysicalMaterial({ roughness: 0.2, metalness: 0.6, clearcoat: 1 }), [])
  const emptyMat = useMemo(() => new MeshPhysicalMaterial({ roughness: 0.4, metalness: 0.15, clearcoat: 1 }), [])
  useEffect(() => () => { mat.dispose(); goldMat.dispose(); emptyMat.dispose() }, [mat, goldMat, emptyMat])
  const facet = useMemo(() => makeFacet().scale(3, 3, 3), []) // ~octahedron-sized
  const body = useRef<Group>(null)
  const partRefs = useRef<(Mesh | null)[]>([])
  const poses = useMemo(() => parts.map(newPose), [parts])
  const lastForm = useRef<FormId>(FORM_OF[0])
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
  // Per-stop Core spots never change: build them once instead of every frame.
  const spots = useMemo(() => ({ land: Array.from({ length: LAST + 1 }, (_, k) => coreSpot(k, false)), hero: coreSpot(0, true) }), [])
  // The whisper's width, read once per element (and again after a resize), not every frame.
  const hintFor = useRef<HTMLElement | null>(null)
  const hintW = useRef(0)
  useEffect(() => {
    const reset = () => { hintFor.current = null }
    addEventListener('resize', reset)
    return () => removeEventListener('resize', reset)
  }, [])
  useFrame((state, dt) => {
    const u = getUI(), t = state.clock.elapsedTime
    const portrait = state.size.width / state.size.height < 0.8
    const fit = coreFit(portrait) // phone: a smaller Core in the strip above the panel; everything around it shrinks with it
    const c = Math.max(shared.c, 0)
    const i = Math.min(Math.floor(c), LAST - 1), raw = clamp(c - i)
    if (portrait) {
      // Phone: pinned to the strip above the panel (camera-relative, so mid-flight it never leaves the screen or drops behind the panel); grows in from the hero spot.
      portraitCore(state.camera.position, shared.fwd, tgt)
      if (c < 1) tgt.lerp(spots.hero, 1 - smoother(raw))
      pos.copy(tgt)
    } else {
      tgt.lerpVectors(spots.land[i], spots.land[i + 1], smoother(raw)).addScaledVector(UP, Math.sin(raw * Math.PI) * 3)
      pos.set(damp(pos.x, tgt.x, 2.4, dt), damp(pos.y, tgt.y, 2.4, dt), damp(pos.z, tgt.z, 2.4, dt))
    }
    RR.crossVectors(shared.fwd, UP).normalize(); UU.crossVectors(RR, shared.fwd).normalize()
    const b = body.current
    if (!b) return
    fx.pulse = damp(fx.pulse, 0, 4, dt); fx.flash = damp(fx.flash, 0, 2, dt); fx.gold = damp(fx.gold, 0, 1.6, dt)
    b.position.copy(pos); b.position.y += Math.sin(t * 1.1) * 0.12
    corePos.copy(b.position)
    // Forms: every part travels from this stop's layout to the next one's, flying apart mid-way. Scroll-driven, so it scrubs both ways; reduced motion swaps at the midpoint with no travel.
    const still = reducedMotion()
    // Contact, layer not opened yet: a slow pulse invites a click (reduced motion: the whisper line alone).
    if (!still && stopNow() === LAST && !getBeyond().used) fx.pulse = Math.max(fx.pulse, 0.4 * (0.5 + 0.5 * Math.sin(t * 1.4)))
    // The whisper line sits just under the Core, centred on it.
    const hint = beyondHint.el
    if (hint) {
      if (hintFor.current !== hint) { hintFor.current = hint; hintW.current = hint.offsetWidth }
      const { width, height } = state.size
      hv.copy(corePos).project(state.camera)
      const x = (hv.x * 0.5 + 0.5) * width, y = (-hv.y * 0.5 + 0.5) * height
      hv.copy(corePos).addScaledVector(UU, 2.1).project(state.camera)
      const r = Math.abs((-hv.y * 0.5 + 0.5) * height - y)
      hint.dataset.cx = String(Math.round(x)); hint.dataset.cy = String(Math.round(y)) // where the Core is on screen (e2e clicks it)
      hint.style.transform = portrait ? '' : `translate(${Math.round(x - hintW.current / 2)}px, ${Math.round(y + r + 10)}px)` // portrait: pinned by CSS
    }
    const fa = FORM_OF[i], fb = FORM_OF[i + 1], m = still ? (raw < 0.5 ? 0 : 1) : smoother(raw)
    // XP bar: its cells sit empty (dark) and fill gold, left to right, as you scroll on from Experience; reduced motion shows it full.
    const xpOn = weightOf(fa, fb, m, 'xp') > 0.5, lit = litCells(still ? 1 : xpFill(scroll.m),XP_CELLS.length)
    partRefs.current.forEach((p, k) => {
      if (!p) return
      const q = blendInto(poses[k], poseAt(fa, k), poseAt(fb, k), m, still ? 0 : SCATTER, k)
      p.position.set(q.p[0], q.p[1], q.p[2]); p.rotation.set(q.r[0], q.r[1], q.r[2]); p.scale.set(q.s[0], q.s[1], q.s[2])
      p.material = !xpOn || CELL_RANK[k] < 0 ? mat : CELL_RANK[k] < lit ? goldMat : emptyMat
    })
    const form = FORM_OF[stopNow()]
    if (form !== lastForm.current) { lastForm.current = form; fx.pulse = 1; spawnSparks(corePos, pal.glow, 0.8) }
    split.current = damp(split.current, u.split && SHARDS > 1 && Math.abs(shared.c - 3) < 0.5 ? 1 : 0, 4, dt)
    const hero = shared.hero
    // At the hero the hero sigil (HeroShards) stands in, so the Core grows in as the hero fades.
    const size = SCALE * fit * (1 + fx.pulse * 0.22) * (1 + hero * 0.55) * (1 - hero * (1 - heroFit(portrait))) * (1 - hero) * (1 - split.current * 0.4)
    b.scale.setScalar(size); b.visible = size > 0.001
    // Square to the screen (the camera's own turn, not a look at it: off-centre, a look-at keystones the forms and tips the anvil's face), then a bounded sway (never past 0.45 rad), so the sigil's letters never turn edge-on.
    sway.current += dt * (0.3 + shared.speed * 0.02)
    b.quaternion.copy(state.camera.quaternion)
    // Phone: the Core sits near the top edge, ~24° off the view axis, so it would show its underside (the anvil reads as slabs). Turn it to face the camera.
    if (portrait) { state.camera.updateMatrixWorld(); state.camera.worldToLocal(hv.copy(corePos)); b.rotateY(-Math.atan2(hv.x, -hv.z)); b.rotateX(Math.atan2(hv.y, -hv.z)) }
    b.rotateY(0.45 * Math.sin(sway.current)); b.rotateX(0.12 * Math.sin(t * 0.4))
    const breathe = 0.5 + 0.5 * Math.sin(t * 2.2)
    mat.color.set(pal.core.color); mat.transmission = pal.core.transmission; mat.thickness = pal.core.thickness
    mat.emissiveIntensity = (u.whole ? 0.8 : 0.35) + fx.flash * 2.5 + fx.pulse * 0.8 + fx.gold * 1.5 + hero * 0.3
    mat.emissive.set(pal.core.emissive).lerp(gold, Math.max(fx.gold * 0.8, u.whole ? 0.5 : 0))
    goldMat.color.copy(gold); goldMat.emissive.copy(gold); goldMat.emissiveIntensity = 0.3 + fx.pulse * 0.8
    emptyMat.color.set(pal.core.color).multiplyScalar(0.08)
    const gl = glow.current
    if (gl) {
      gl.position.copy(corePos).addScaledVector(shared.fwd, 0.5)
      gl.scale.setScalar(fit * (5 + hero * 6 + fx.flash * 6 + fx.gold * 7 + breathe * hero) * (weightOf(fa, fb, m, 'envelope') * 0.25 + 1))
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
      mesh.scale.setScalar(fit * (1 + (1 - a) * grow)); (mesh.material as MeshBasicMaterial).opacity = a
    }
    ring(shock.current, fx.flash, 4.5)
    ring(goldShock.current, fx.gold, 5.5)
    // Forge embers: sparks rising behind the anvil (never in front of it, so they don't cover it), swinging side to side.
    const rr = RR, uu = UU
    const em = embers.current
    if (em) {
      const forge = weightOf(fa, fb, m, 'anvil')
      em.visible = forge > 0.05
      if (em.visible) {
        emberData.ph.forEach((ph, k) => {
          const life = (t * 0.35 + ph[2]) % 1, a = ph[0] + t * 0.8
          const x = Math.cos(a) * ph[1] * fit, y = (life * 3.4 - 1.2) * fit, back = (0.9 + Math.abs(Math.sin(a)) * ph[1] * 0.6) * fit
          emberData.a[k * 3] = corePos.x + rr.x * x + uu.x * y + shared.fwd.x * back
          emberData.a[k * 3 + 1] = corePos.y + rr.y * x + uu.y * y + shared.fwd.y * back
          emberData.a[k * 3 + 2] = corePos.z + rr.z * x + uu.z * y + shared.fwd.z * back
        })
        em.geometry.attributes.position.needsUpdate = true
        ;(em.material as PointsMaterial).opacity = forge
      }
    }
    // Experience stop: one orbiting shard per role.
    shards.current.forEach((s, k) => {
      if (!s) return
      s.visible = split.current > 0.02
      const a = t * 0.5 + (k * Math.PI * 2) / SHARDS, r = 2.3 * fit * split.current
      s.position.copy(corePos).addScaledVector(rr, Math.cos(a) * r).addScaledVector(uu, Math.sin(a) * r * 0.75)
      s.scale.setScalar(fit * split.current * (u.role === k ? 0.62 : 0.4))
      s.rotation.y += dt * 1.2
    })
    // Absorbed shards orbit the Core as gold satellites until all four merge in.
    satR.current = damp(satR.current, u.whole ? 0 : 1, 2.5, dt)
    sats.current.forEach((s, k) => {
      if (!s) return
      s.visible = relicArrived[k] && satR.current > 0.02
      const a = t * 1.1 + (k * Math.PI) / 2, r = 1.9 * fit * (1 + hero * 0.5) * satR.current
      s.position.copy(corePos).addScaledVector(rr, Math.cos(a) * r).addScaledVector(shared.fwd, Math.sin(a) * r).addScaledVector(uu, Math.sin(a * 2) * 0.3)
      s.scale.setScalar(0.16 * fit * satR.current); s.rotation.y += dt * 3
    })
    const h = halo.current
    if (h) { h.visible = u.whole; h.position.copy(corePos); h.scale.setScalar(fit); h.rotation.x = t * 0.4; h.rotation.y = t * 0.3 }
  })
  const onCore = () => {
    const stop = stopNow()
    fx.pulse = 1
    if (stop === 0) { fx.flash = 0.7; spawnSparks(corePos, pal.glow, 1.4); goToStop(1) }
    else if (stop === 3 && SHARDS > 1) setUI({ split: !getUI().split })
    else { spawnSparks(corePos, pal.glow, 0.7); if (stop === LAST) openBeyond() }
  }
  const blending = blendOf(pal)
  return (
    <>
      <group ref={body} {...hover} onClick={(e) => { e.stopPropagation(); onCore() }}>
        {parts.map((g, k) => <mesh key={k} ref={(el) => { partRefs.current[k] = el }} geometry={g} material={mat} />)}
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
