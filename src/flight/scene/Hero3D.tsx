import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Euler, MathUtils, Matrix4, Quaternion, Vector3, type InstancedMesh, type LineBasicMaterial, type LineSegments, type Mesh, type Sprite, type SpriteMaterial } from 'three'
import type { WorldPalette } from '../palette'
import { frameUp, heroFit, navCorner, navSpan, right, STOPS } from '../route'
import { goToStop } from '../scrollDriver'
import { getUI, navLabelEls, setUI } from '../store'
import { corePos } from './Core'
import { hover } from './Debris'
import { blendOf, glowTexture, spawnSparks } from './Effects'
import { makeFacet } from './sigil'
import { shared } from './Rig'

const clamp = (v: number, a: number, b: number) => MathUtils.clamp(v, a, b)
/** Half of each nav label's width plus a margin, cached (offsetWidth every frame would force layout); reset when a label resizes. */
const labelHalf: number[] = []
const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10)

/** The hero: a belt of clickable debris orbiting the Core and five nav markers (sigil facets) with DOM labels. */
export default function Hero3D({ belt: BELT, pal }: { belt: number; pal: WorldPalette }) {
  const facet = useMemo(() => makeFacet().scale(5, 5, 5), [])
  const beltRef = useRef<InstancedMesh>(null)
  const navs = useRef<(Mesh | null)[]>([])
  const navGlows = useRef<(Sprite | null)[]>([])
  const tether = useRef<LineSegments>(null)
  const tetherPos = useMemo(() => new Float32Array(5 * 2 * 3), [])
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
  useEffect(() => {
    const ro = new ResizeObserver((es) => es.forEach((e) => { labelHalf[navLabelEls.indexOf(e.target as HTMLButtonElement)] = 0 }))
    navLabelEls.forEach((el) => el && ro.observe(el))
    return () => ro.disconnect()
  }, [])
  const tmp = useMemo(() => ({ m: new Matrix4(), q: new Quaternion(), e: new Euler(), sc: new Vector3(1, 1, 1), p: new Vector3(), v: new Vector3() }), [])
  useFrame((state) => {
    const amt = smoother(shared.hero), t = state.clock.elapsedTime, now = performance.now() / 1000
    const fit = heroFit(state.size.width / state.size.height < 0.8)
    const m = beltRef.current
    if (m) {
      m.visible = amt > 0.01
      if (m.visible) {
        for (let k = 0; k < BELT; k++) {
          const a = d.ang[k] + t * d.spd[k], since = now - d.hid[k]
          const grow = since < 1.6 ? 0 : since < 2.8 ? smoother((since - 1.6) / 1.2) : 1
          const fr = d.rad[k] * fit
          tmp.p.copy(corePos).addScaledVector(basis.A, Math.cos(a) * fr).addScaledVector(basis.B, Math.sin(a) * fr).addScaledVector(basis.N, d.h[k])
          tmp.e.set(t * 0.7 + k, t * 0.5 + k * 2, 0); tmp.q.setFromEuler(tmp.e)
          tmp.sc.setScalar(d.s[k] * amt * grow + 1e-4)
          m.setMatrixAt(k, tmp.m.compose(tmp.p, tmp.q, tmp.sc))
        }
        m.instanceMatrix.needsUpdate = true
      }
    }
    const nav = getUI().nav, { width: W, height: H } = state.size
    navs.current.forEach((s, k) => {
      if (!s) return
      s.visible = amt > 0.01
      // Docked in the four corners and below the sigil beyond the sigil's span, drifting a little, so no marker or label ever crosses the mark.
      const [sx, sy] = navCorner(k, W / H)
      s.position.copy(corePos).addScaledVector(basis.A, (sx * navSpan(W / H)[0] + Math.sin(t * 0.37 + k * 1.7) * 0.3) * fit).addScaledVector(basis.U, (sy * navSpan(W / H)[1] + Math.sin(t * 0.43 + k * 2.3) * 0.25) * fit)
      const mul = (W / H < 0.8 ? 0.55 : 1) * (nav === k ? 1.3 : 1), pulse = 1 + Math.sin(t * 2 + k * 1.3) * 0.06
      s.scale.set(0.37, 0.68, 0.37).multiplyScalar(amt * pulse * mul)
      const gl = navGlows.current[k]
      if (gl) {
        gl.visible = s.visible; gl.position.copy(s.position); gl.scale.setScalar(amt * (nav === k ? 3.6 : 2.6) * pulse)
        ;(gl.material as SpriteMaterial).opacity = (nav === k ? 0.85 : 0.55) * amt * pal.glowOpacity
      }
      tmp.v.copy(corePos).lerp(s.position, 0.4) // the line leaves from the sigil's edge, not through its middle
      tetherPos.set([tmp.v.x, tmp.v.y, tmp.v.z, s.position.x, s.position.y, s.position.z], k * 6)
      s.rotation.y = Math.sin(t * 0.8 + k) * 0.7
      const el = navLabelEls[k]
      if (!el) return
      tmp.v.copy(s.position).addScaledVector(basis.U, sy * 0.95 * amt * pulse * mul).project(state.camera) // label anchors just beyond the marker tip
      const half = (labelHalf[k] ||= el.offsetWidth / 2 + 8) // keep the whole label on screen
      el.style.transform = `translate3d(${clamp((tmp.v.x * 0.5 + 0.5) * W, half, W - half).toFixed(1)}px,${((-tmp.v.y * 0.5 + 0.5) * H + (sy > 0 ? -6 : 6)).toFixed(1)}px,0) translate(-50%,${sy > 0 ? '-100%' : '0'})`
      const live = amt > 0.5 || document.activeElement === el // never hide the focused label: the arrived panel takes focus from it (scrollDriver)
      el.style.opacity = amt.toFixed(3)
      el.style.pointerEvents = amt > 0.5 ? 'auto' : 'none'
      el.tabIndex = live ? 0 : -1
      if (live) el.removeAttribute('aria-hidden')
      else el.setAttribute('aria-hidden', 'true')
    })
    if (tether.current) {
      tether.current.visible = amt > 0.01; tether.current.geometry.attributes.position.needsUpdate = true
      ;(tether.current.material as LineBasicMaterial).opacity = 0.22 * amt
    }
    const copy = document.getElementById('hero')
    if (copy) { copy.style.opacity = amt.toFixed(3); copy.style.transform = `translateY(${((1 - amt) * 24).toFixed(1)}px)` }
  })
  const blending = blendOf(pal)
  return (
    <>
      <instancedMesh ref={beltRef} geometry={facet} args={[undefined, undefined, BELT]} frustumCulled={false} {...hover}
        onClick={(e) => { e.stopPropagation(); if (e.instanceId == null) return; d.hid[e.instanceId] = performance.now() / 1000; spawnSparks(e.point) }}>
        <meshStandardMaterial color={pal.belt} flatShading metalness={0.4} roughness={0.3} />
      </instancedMesh>
      {[0, 1, 2, 3, 4].map((k) => (
        <mesh key={k} geometry={facet} ref={(el) => { navs.current[k] = el }}
          onPointerOver={() => { hover.onPointerOver(); setUI({ nav: k }) }} onPointerOut={() => { hover.onPointerOut(); setUI({ nav: -1 }) }}
          onClick={(e) => { e.stopPropagation(); spawnSparks(e.object.position, pal.glow, 0.8); goToStop(k + 1) }}>
          <meshPhysicalMaterial color={pal.nav.color} flatShading roughness={0.06} clearcoat={1} emissive={pal.nav.emissive} emissiveIntensity={1.5} />
        </mesh>
      ))}
      {[0, 1, 2, 3, 4].map((k) => (
        <sprite key={k} ref={(el) => { navGlows.current[k] = el }}>
          <spriteMaterial map={glowTexture} color={pal.edge} transparent depthWrite={false} blending={blending} fog={false} />
        </sprite>
      ))}
      <lineSegments ref={tether} frustumCulled={false}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[tetherPos, 3]} /></bufferGeometry>
        <lineBasicMaterial color={pal.edge} transparent depthWrite={false} fog={false} />
      </lineSegments>
    </>
  )
}
