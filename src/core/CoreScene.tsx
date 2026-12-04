import '../threeConsole' // must run before any Canvas creates R3F's THREE.Clock
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import type { MotionValue } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CHAPTERS, type ChapterId } from '../chapters'
import { useCurrentChapter } from '../hooks/useCurrentChapter'
import type { Theme } from '../theme'
import { registerClick } from '../easterEggs'
import { makeSigil } from '../flight/scene/sigil'
import { coreStateAt } from './state'
import { corePlacement, POSE, SIGIL_SCALE } from './Silhouette'

type Tier = 'full' | 'lite' | 'static'
type Props = {
  tier: Tier
  theme: Theme
  t: MotionValue<number>
  onContextLost(): void
  onReady?(): void
}

// ---------- geometry: the sigil, in pieces that fit back together exactly ----------

/** Unit-depth sigil pieces (centred in z, so scaling z by d gives the depth-d sigil) and the merged whole. */
function buildSigil() {
  const parts = makeSigil(1)
  // While whole, one mesh draws the sigil: separate piece meshes leave hairline seams between them.
  const whole = mergeGeometries(parts)
  return {
    whole,
    parts: parts.map((geometry) => {
      geometry.computeBoundingBox()
      const c = geometry.boundingBox!.getCenter(new THREE.Vector3())
      // The cross is centred (zero direction) and stays home; the letter strokes fly out.
      return { geometry, dir: c.lengthSq() < 0.01 ? c.set(0, 0, 0) : c.normalize() }
    }),
  }
}

// ---------- look per theme ----------

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

const LOOK = {
  dark: {
    stone: '#b39573', // Origin: dull bronze (darker reads black under the dim Origin light)
    glass: '#e8d6bc', // Contact: warm polished off-white, like the flight Core
    // Clear glass at dusk only refracts a dark sky; keep some body so the polished sigil still reads lit.
    transmission: 0.55,
    sky: '#14110e',
    attenuation: '#d9772b',
    attenuationDistance: 3.5,
    key: { color: '#ffe2bf', intensity: 2.2, position: [-4, 5, 4] },
    rim: { color: '#d9772b', intensity: 2.2, position: [5, -1, -4] }, // copper edge light
    keyDim: '#cfc3b2', // Origin's key: neutral, so the dull sigil isn't tinted
    fill: { color: '#a8743f', intensity: 1.8, position: [-4, -5, 2] }, // separates the lower faces from the sky
    ambient: 0.15,
    env: 1,
    shadow: '#080604',
    shadowOpacity: 0.5,
  },
  light: {
    stone: '#5a4636', // ink brown on paper
    transmission: 1,
    sky: '#efe8dc', // paper all round: glass reflects bright paper above, darker ink below
    glass: '#e9c39b', // copper-tinted glass
    attenuation: '#b4561a',
    attenuationDistance: 4,
    key: { color: '#fff3df', intensity: 3.2, position: [4, 6, 5] }, // sun
    rim: { color: '#e8a468', intensity: 1.2, position: [-5, 1, -4] },
    keyDim: '#f2efea',
    fill: { color: '#d9c7ae', intensity: 0.5, position: [-4, -5, 2] },
    ambient: 0.55,
    env: 1.15,
    shadow: '#6e5a48',
    shadowOpacity: 0.3,
  },
} as const

/** Light sources the faces reflect: thin strips give crisp, separate highlights per face. */
function Lightformers({ theme }: { theme: Theme }) {
  const sky = <color attach="background" args={[LOOK[theme].sky]} />
  const strips = (color: string, intensity: number) =>
    [0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2 + 0.3
      return (
        <Lightformer
          key={i}
          form="rect"
          color={color}
          intensity={intensity * (i % 2 ? 0.6 : 1)}
          scale={[0.35, 5, 1]}
          position={[Math.cos(a) * 6, (i % 3) - 1, Math.sin(a) * 6]}
          target={[0, 0, 0]}
        />
      )
    })
  if (theme === 'light')
    return (
      <>
        {sky}
        <Lightformer
          form="rect"
          intensity={2}
          color="#fff4e2"
          scale={[10, 4, 1]}
          position={[0, 6, 0]}
          rotation-x={Math.PI / 2}
        />
        <Lightformer form="circle" intensity={14} color="#fff6e6" scale={1.6} position={[4, 5, 4]} target={[0, 0, 0]} />
        {strips('#fffaf0', 2.4)}
        <Lightformer
          form="rect"
          intensity={1}
          color="#5a4636"
          scale={[16, 16, 1]}
          position={[0, -5, 0]}
          rotation-x={-Math.PI / 2}
        />
      </>
    )
  return (
    <>
      {sky}
      <Lightformer
        form="rect"
        intensity={0.8}
        color="#e8b98a"
        scale={[8, 3, 1]}
        position={[0, 6, 0]}
        rotation-x={Math.PI / 2}
      />
      <Lightformer
        form="rect"
        intensity={1.8}
        color="#eec6b2"
        scale={[14, 0.6, 1]}
        position={[3, -1, -6]}
        target={[0, 0, 0]}
      />
      {strips('#f2c898', 2)}
    </>
  )
}

// ---------- backdrop: the sky gradient, opaque so glass has something to refract ----------

const BACKDROP_VS = `varying float vY; void main() { vY = position.y * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.9999, 1.0); }`
const BACKDROP_FS = `
uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying float vY;
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
void main() {
  // Mix in sRGB like the CSS gradient does, then hand three linear colour.
  vec3 c = vY > 0.5 ? mix(mid, top, (vY - 0.5) * 2.0) : mix(low, mid, vY * 2.0);
  gl_FragColor = vec4(toLinear(c), 1.0);
  #include <colorspace_fragment>
}`

function srgb(hex: string) {
  const c = new THREE.Color()
  c.setStyle(hex, THREE.NoColorSpace) // keep raw sRGB numbers; the shader linearises
  return c
}

function Backdrop({ theme }: { theme: Theme }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BACKDROP_VS,
        fragmentShader: BACKDROP_FS,
        uniforms: {
          top: { value: new THREE.Color() },
          mid: { value: new THREE.Color() },
          low: { value: new THREE.Color() },
        },
        depthWrite: false,
      }),
    [],
  )
  useLayoutEffect(() => {
    mat.uniforms.top.value = srgb(css('--sky-top'))
    mat.uniforms.mid.value = srgb(css('--bg'))
    mat.uniforms.low.value = srgb(css('--sky-low'))
  }, [mat, theme])
  return (
    <mesh frustumCulled={false} renderOrder={-1} material={mat}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}

// ---------- the sigil ----------

const SHADOW_FS = `uniform vec3 color; uniform float opacity; varying vec2 vUv;
void main() { float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(color, opacity * pow(1.0 - smoothstep(0.0, 1.0, d), 1.6)); }`
const SHADOW_VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

const BURST_OUT_S = 0.35
const BURST_BACK_S = 1.2
const BURST_REACH = 1.4 // piece distance at the peak, in ring radii, on top of the scroll pose
const BACKGROUND = 'html,body,#root,main,section'
const smooth01 = (x: number) => x * x * (3 - 2 * x)
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt))

function Sigil({ tier, theme, t, chapter }: Pick<Props, 'tier' | 'theme' | 't'> & { chapter: ChapterId }) {
  const place = useRef<THREE.Group>(null!)
  const tilt = useRef<THREE.Group>(null!)
  const spin = useRef<THREE.Group>(null!)
  const pointer = useRef({ x: 0, y: 0 })
  const invalidate = useThree((s) => s.invalidate)
  const canvas = useThree((s) => s.gl.domElement)
  const look = LOOK[theme]

  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        thickness: 1.4,
        ior: 1.5,
        clearcoat: 0.6, // stays > 0 so the shader compiles once
        clearcoatRoughness: 0.08,
        transmission: 0.001, // never exactly 0: crossing 0 recompiles the program mid-scroll
      }),
    [],
  )
  const key = useRef<THREE.DirectionalLight>(null!)
  const rim = useRef<THREE.DirectionalLight>(null!)
  const ambient = useRef<THREE.AmbientLight>(null!)
  const stone = useMemo(() => new THREE.Color(), [])
  const glass = useMemo(() => new THREE.Color(), [])
  const keyLit = useMemo(() => new THREE.Color(), [])
  const keyDim = useMemo(() => new THREE.Color(), [])
  const pieces = useMemo(() => {
    const { whole, parts } = buildSigil()
    return {
      solid: new THREE.Mesh(whole, material),
      list: parts.map((s, i) => {
        const mesh = new THREE.Mesh(s.geometry, material)
        const h = (n: number) => {
          const x = Math.sin((i + 1) * n * 91.7) * 43758.5
          return x - Math.floor(x)
        }
        // Orbit target: outward in the sigil's plane with a little depth, so the strokes circle the cross instead of exploding.
        const ring = new THREE.Vector3(s.dir.x, s.dir.y, (h(1) - 0.5) * 0.6).normalize().multiplyScalar(0.75 + 0.35 * h(1))
        if (s.dir.lengthSq() === 0) ring.set(0, 0, 0)
        const axis = new THREE.Vector3(h(2) - 0.5, h(3) - 0.5, h(4) - 0.5).normalize()
        return { mesh, ring, axis, phase: h(5) * Math.PI * 2, speed: 0.4 + 0.4 * h(6) }
      }),
    }
  }, [material])
  useEffect(
    () => () => [pieces.solid, ...pieces.list.map((s) => s.mesh)].forEach((m) => m.geometry.dispose()),
    [pieces],
  )

  const shadow = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SHADOW_VS,
        fragmentShader: SHADOW_FS,
        transparent: true,
        depthWrite: false,
        uniforms: {
          color: { value: new THREE.Color() },
          opacity: { value: 0 },
        },
      }),
    [],
  )

  useLayoutEffect(() => {
    stone.set(look.stone)
    glass.set(look.glass)
    keyLit.set(look.key.color)
    keyDim.set(look.keyDim)
    material.attenuationColor.set(look.attenuation)
    material.attenuationDistance = look.attenuationDistance
    shadow.uniforms.color.value.set(look.shadow)
    invalidate()
  }, [look, material, shadow, invalidate, stone, glass, keyLit, keyDim])

  // Pointer tilt (full only). The canvas ignores pointer events, so read the window.
  useEffect(() => {
    if (tier !== 'full') return
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / innerWidth) * 2 - 1
      pointer.current.y = (e.clientY / innerHeight) * 2 - 1
    }
    addEventListener('pointermove', move, { passive: true })
    return () => removeEventListener('pointermove', move)
  }, [tier])

  // Easter egg: five quick clicks on the sigil. The canvas sits behind the page, so listen on the window and
  // hit-test against the sigil's placement; links, buttons and the inspect panel never count.
  const burst = useRef({ at: -1 }) // start time in L.time seconds; -1 idle, -2 requested
  useEffect(() => {
    if (tier === 'static') return
    const mark = () => {
      const at = corePlacement(innerWidth, innerHeight)
      canvas.dataset.coreX = String(Math.round(at.x))
      canvas.dataset.coreY = String(Math.round(at.y))
    }
    const click = (e: MouseEvent) => {
      // Page background only (never content), no text selection in progress. Not gated on e.detail: rapid real clicks count up.
      if (!(e.target as Element | null)?.matches?.(BACKGROUND)) return
      if (getSelection()?.isCollapsed === false || burst.current.at !== -1) return
      const at = corePlacement(innerWidth, innerHeight)
      // The circle is a deliberate approximation of the sigil's silhouette.
      if (Math.hypot(e.clientX - at.x, e.clientY - at.y) > at.r * 1.1) return
      if (registerClick(e.timeStamp)) burst.current.at = -2
    }
    mark()
    canvas.dataset.egg = 'armed'
    addEventListener('click', click)
    addEventListener('resize', mark)
    return () => {
      removeEventListener('click', click)
      removeEventListener('resize', mark)
      delete canvas.dataset.egg
      delete canvas.dataset.shatter
      burst.current.at = -1
    }
  }, [tier])

  const isStatic = tier === 'static'
  const staticT = CHAPTERS.findIndex((c) => c.id === chapter)
  useEffect(() => {
    if (isStatic) invalidate()
  }, [isStatic, staticT, invalidate])

  const live = useRef({ t: Number.NaN, time: 0, tx: 0, ty: 0, w: 0, h: 0, at: corePlacement(1, 1) })
  const meshes = useMemo(() => [pieces.solid, ...pieces.list.map((s) => s.mesh)], [pieces])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const L = live.current
    const target = isStatic ? staticT : t.get()
    L.t = Number.isNaN(L.t) || isStatic ? target : damp(L.t, target, 5, dt)
    if (!isStatic) L.time += dt
    const p = coreStateAt(L.t)
    // Burst 0 -> 1 -> 0 over the scroll pose: quick ease-out, then a slow even ease-in-out home. Ends at exactly 0.
    const B = burst.current
    let b = 0
    if (B.at === -2) {
      B.at = L.time
      canvas.dataset.shatter = 'on'
    }
    if (B.at >= 0) {
      const el = L.time - B.at
      if (el >= BURST_OUT_S + BURST_BACK_S) {
        B.at = -1
        delete canvas.dataset.shatter
      } else if (el < BURST_OUT_S) b = 1 - (1 - el / BURST_OUT_S) ** 3
      else b = 1 - smooth01((el - BURST_OUT_S) / BURST_BACK_S)
    }
    const spread = p.spread + b * BURST_REACH

    // Placement: CSS px from the shared layout, converted to world units at z = 0.
    const { width: W, height: H } = state.size
    const vp = state.viewport
    if (L.w !== W || L.h !== H) [L.w, L.h, L.at] = [W, H, corePlacement(W, H)] // only on resize
    const at = L.at
    place.current.position.set((at.x / W - 0.5) * vp.width, (0.5 - at.y / H) * vp.height, 0)
    place.current.scale.setScalar((at.r / H) * vp.height * (1 - 0.4 * p.spread))

    // Material: dull ink -> polished copper glass.
    material.roughness = p.roughness
    material.transmission = Math.max(0.001, p.transmission * look.transmission)
    material.clearcoat = 0.15 + 0.85 * (1 - p.roughness)
    material.color.lerpColors(stone, glass, Math.min(1, p.transmission / 0.6))
    const apart = spread > 0.002 // swap to the solid only once pieces are sub-pixel from home
    pieces.solid.visible = !apart
    for (const s of pieces.list) s.mesh.visible = apart
    // Depth per chapter: unit-depth pieces scaled in z (scale before rotation, so turned pieces stay unsheared).
    for (const m of meshes) m.scale.set(SIGIL_SCALE, SIGIL_SCALE, SIGIL_SCALE * p.depth)
    key.current.intensity = look.key.intensity * (0.5 + 0.5 * p.light)
    // Warm colour arrives with the polish: neutral key and almost no rim on the dull sigil.
    const dusk = Math.min(1, Math.max(0, (p.light - 0.4) / 0.6)) // 0 at Origin, 1 from Projects on
    key.current.color.lerpColors(keyDim, keyLit, dusk)
    rim.current.intensity = look.rim.intensity * dusk * dusk
    ambient.current.intensity = look.ambient * (0.5 + 0.5 * p.light)
    // Scene-wide: the renderer uses scene.environmentIntensity for scene.environment (material.envMapIntensity is ignored).
    state.scene.environmentIntensity = look.env * p.light

    // Motion: slow sway, pointer tilt, pieces orbit the cross and always come home at spread 0.
    // A bounded sway, never a spin: at most turnY + 0.25 = 0.5 rad from frontal, so the letters never turn edge-on.
    spin.current.rotation.y = POSE.turnY + 0.25 * Math.sin(L.time * 0.3)
    if (tier === 'full') {
      L.tx = damp(L.tx, pointer.current.y * 0.12, 2.5, dt)
      L.ty = damp(L.ty, pointer.current.x * 0.18, 2.5, dt)
    }
    tilt.current.rotation.set(POSE.tiltX + L.tx, L.ty, POSE.tiltZ)
    pieces.list.forEach((s, i) => {
      const bob = 0.06 * Math.sin(L.time * s.speed + s.phase)
      s.mesh.position.copy(s.ring).multiplyScalar(spread)
      s.mesh.position.y += bob * spread
      s.mesh.quaternion.setFromAxisAngle(s.axis, spread * (0.5 + 0.35 * Math.sin(L.time * s.speed * 0.7 + i)))
    })
    shadow.uniforms.opacity.value = look.shadowOpacity * (0.55 + 0.45 * p.light) * (1 - 0.4 * p.spread)
  })

  return (
    <>
      <ambientLight ref={ambient} />
      <directionalLight ref={key} color={look.key.color} position={[...look.key.position]} />
      <directionalLight ref={rim} color={look.rim.color} position={[...look.rim.position]} />
      <directionalLight color={look.fill.color} intensity={look.fill.intensity} position={[...look.fill.position]} />
      <group ref={place}>
        <mesh material={shadow} position={[0, -1.75, -0.6]} scale={[2.2, 0.42, 1]}>
          <planeGeometry args={[1, 1]} />
        </mesh>
        <group ref={tilt}>
          <group ref={spin} scale={[1, POSE.stretch, 1]}>
            <primitive object={pieces.solid} />
            {pieces.list.map((s, i) => (
              <primitive key={i} object={s.mesh} />
            ))}
          </group>
        </group>
      </group>
    </>
  )
}

// ---------- canvas ----------

const CHAPTER_FADE_MS = 180

export default function CoreScene({ tier, theme, t, onContextLost, onReady }: Props) {
  const isStatic = tier === 'static'
  // Static tier: dip to the sky and back when the chapter (and so the pose) changes.
  const chapter = useCurrentChapter()
  const [shown, setShown] = useState(chapter)
  useEffect(() => {
    if (!isStatic || chapter === shown) return
    const id = setTimeout(() => setShown(chapter), CHAPTER_FADE_MS)
    return () => clearTimeout(id)
  }, [isStatic, chapter, shown])
  const fading = isStatic && chapter !== shown

  const cleanup = useRef<() => void>(() => {})
  useEffect(() => () => cleanup.current(), [])

  return (
    <div
      className="absolute inset-0"
      style={{
        opacity: fading ? 0 : 1,
        transition: `opacity ${CHAPTER_FADE_MS}ms ease`,
      }}
    >
      <Canvas
        dpr={tier === 'lite' ? [1, 1.5] : [1, 2]}
        frameloop={isStatic ? 'demand' : 'always'}
        camera={{ position: [0, 0, 10], fov: 28 }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping
          gl.transmissionResolutionScale = tier === 'lite' ? 0.5 : 1
          let alive = true
          // R3F forces a context loss itself when it unmounts; only a real loss should switch to the silhouette.
          const lost = () => alive && onContextLost()
          gl.domElement.addEventListener('webglcontextlost', lost)
          cleanup.current = () => {
            alive = false
            gl.domElement.removeEventListener('webglcontextlost', lost)
          }
          requestAnimationFrame(() => requestAnimationFrame(() => alive && onReady?.()))
        }}
      >
        <Backdrop theme={theme} />
        <Environment key={theme} resolution={128}>
          <Lightformers theme={theme} />
        </Environment>
        <Sigil tier={tier} theme={theme} t={t} chapter={shown} />
      </Canvas>
    </div>
  )
}
