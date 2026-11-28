import '../threeConsole' // must run before any Canvas creates R3F's THREE.Clock
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import type { MotionValue } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { CHAPTERS, type ChapterId } from '../chapters'
import { useCurrentChapter } from '../hooks/useCurrentChapter'
import type { Theme } from '../theme'
import { registerClick } from '../easterEggs'
import { coreStateAt } from './state'
import { corePlacement, ICO_FACES, POSE, ROUGH_CORNERS } from './Silhouette'

type Tier = 'full' | 'lite' | 'static'
type Props = {
  tier: Tier
  theme: Theme
  t: MotionValue<number>
  onContextLost(): void
  onReady?(): void
}

// ---------- geometry: the stone, cut into shards that fit back together exactly ----------

type V = THREE.Vector3
const key = (v: V) => `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`

/** Fibonacci-sphere directions: even, deterministic shard seeds. */
function seeds(n: number): V[] {
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n
    const a = i * Math.PI * (3 - Math.sqrt(5))
    const r = Math.sqrt(1 - y * y)
    return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
  })
}

/**
 * Each icosahedron face is split in four. A vertex has two positions: `rough` (on the uncut stone's
 * flat faces) and `cut` (80 facets). Triangles are grouped by nearest seed
 * into shards; each shard is closed with walls down to the centre, so together they are the solid.
 */
function buildShards(count: number) {
  const corners = ROUGH_CORNERS.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  const unit = corners.map((c) => c.clone().normalize())
  type P = { rough: V; cut: V }
  const tris: [P, P, P][] = []
  for (const [i, j, k] of ICO_FACES) {
    // The cut keeps its 12 points proud of the facets between them, so it reads as a cut stone, not a ball.
    const c = [i, j, k].map((n) => ({
      rough: corners[n],
      cut: unit[n].clone().multiplyScalar(1.1),
    }))
    const mid = (a: P, b: P) => ({
      rough: a.rough.clone().add(b.rough).multiplyScalar(0.5),
      cut: a.cut.clone().add(b.cut).normalize().multiplyScalar(0.97),
    })
    const [ab, bc, ca] = [mid(c[0], c[1]), mid(c[1], c[2]), mid(c[2], c[0])]
    tris.push([c[0], ab, ca], [ab, c[1], bc], [ca, bc, c[2]], [ab, bc, ca])
  }
  const dirs = seeds(count)
  const groups: [P, P, P][][] = dirs.map(() => [])
  for (const tri of tris) {
    const centre = tri[0].cut.clone().add(tri[1].cut).add(tri[2].cut)
    let best = 0
    dirs.forEach((d, i) => d.dot(centre) > dirs[best].dot(centre) && (best = i))
    groups[best].push(tri)
  }
  const origin: P = { rough: new THREE.Vector3(), cut: new THREE.Vector3() }
  /** Base = rough positions, morph target = cut; flat normals for both. */
  const morphing = (list: [P, P, P][]) => {
    const geo = (pick: 'rough' | 'cut') => {
      const g2 = new THREE.BufferGeometry()
      g2.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          list.flatMap((t) => t.flatMap((p) => p[pick].toArray())),
          3,
        ),
      )
      g2.computeVertexNormals() // non-indexed: one flat normal per facet
      return g2
    }
    const rough = geo('rough')
    const cut = geo('cut')
    rough.morphAttributes.position = [cut.attributes.position]
    rough.morphAttributes.normal = [cut.attributes.normal]
    return rough
  }
  // While whole, one mesh draws the stone: separate shard meshes leave hairline seams between them.
  const whole = morphing(tris)
  const shards = groups
    .filter((g) => g.length)
    .map((g) => {
      // Edges used once inside the shard are its boundary: close each with a wall to the centre.
      const use = new Map<string, number>()
      const ek = (a: P, b: P) => [key(a.cut), key(b.cut)].sort().join('|')
      for (const t of g)
        for (let e = 0; e < 3; e++) {
          const k = ek(t[e], t[(e + 1) % 3])
          use.set(k, (use.get(k) ?? 0) + 1)
        }
      const out: [P, P, P][] = [...g]
      for (const t of g)
        for (let e = 0; e < 3; e++) {
          const [a, b] = [t[e], t[(e + 1) % 3]]
          if (use.get(ek(a, b)) === 1) out.push([b, a, origin]) // reversed edge: wall faces outward
        }
      const rough = morphing(out)
      // Group 0: outer facets. Group 1: inner walls (own material, pushed back in depth).
      rough.addGroup(0, g.length * 3, 0)
      rough.addGroup(g.length * 3, (out.length - g.length) * 3, 1)
      const centre = g.reduce((s, t) => s.add(t[0].cut).add(t[1].cut).add(t[2].cut), new THREE.Vector3()).normalize()
      return { geometry: rough, dir: centre }
    })
  return { whole, shards }
}

// ---------- look per theme ----------

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

const LOOK = {
  dark: {
    stone: '#8e8898', // Origin: dull, uncut
    glass: '#ece6ff', // Contact: clear, faintly violet
    // Clear glass at dusk only refracts a dark sky; keep some body so the polished stone still reads lit.
    transmission: 0.55,
    sky: '#0e0c15',
    attenuation: '#b3a0f0',
    attenuationDistance: 3.5,
    key: { color: '#d2c6ff', intensity: 2.2, position: [-4, 5, 4] },
    rim: { color: '#f2cdb8', intensity: 2.2, position: [5, -1, -4] }, // the last of the dusk light
    keyDim: '#b4afbd', // Origin's key: neutral, so the uncut stone isn't tinted
    fill: { color: '#9a9cb8', intensity: 1.8, position: [-4, -5, 2] }, // separates the lower facets from the sky
    ambient: 0.15,
    env: 1,
    shadow: '#060509',
    shadowOpacity: 0.5,
  },
  light: {
    stone: '#d6dae2',
    transmission: 1,
    sky: '#e4ecf6', // daylight all round: glass reflects bright sky above, darker ground below
    glass: '#ffffff',
    attenuation: '#cfe2f4',
    attenuationDistance: 4,
    key: { color: '#fff3df', intensity: 3.2, position: [4, 6, 5] }, // sun
    rim: { color: '#d6e4ff', intensity: 1.2, position: [-5, 1, -4] },
    keyDim: '#f2efea',
    fill: { color: '#c9d4e6', intensity: 0.5, position: [-4, -5, 2] },
    ambient: 0.55,
    env: 1.15,
    shadow: '#6f7f99',
    shadowOpacity: 0.3,
  },
} as const

/** Light sources the facets reflect: thin strips give crisp, separate highlights per facet. */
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
          color="#eef4ff"
          scale={[10, 4, 1]}
          position={[0, 6, 0]}
          rotation-x={Math.PI / 2}
        />
        <Lightformer form="circle" intensity={14} color="#fff6e6" scale={1.6} position={[4, 5, 4]} target={[0, 0, 0]} />
        {strips('#ffffff', 2.4)}
        <Lightformer
          form="rect"
          intensity={1}
          color="#4d5a72"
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
        color="#a796e8"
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
      {strips('#c9bbff', 2)}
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

// ---------- the crystal ----------

const SHADOW_FS = `uniform vec3 color; uniform float opacity; varying vec2 vUv;
void main() { float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(color, opacity * pow(1.0 - smoothstep(0.0, 1.0, d), 1.6)); }`
const SHADOW_VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

const SYNCED = ['roughness', 'transmission', 'clearcoat', 'attenuationDistance'] as const
const BURST_OUT_S = 0.35
const BURST_BACK_S = 1.2
const BURST_REACH = 1.4 // shard distance at the peak, in ring radii, on top of the scroll pose
const BACKGROUND = 'html,body,#root,main,section'
const smooth01 = (x: number) => x * x * (3 - 2 * x)
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt))

function Crystal({ tier, theme, t, chapter }: Pick<Props, 'tier' | 'theme' | 't'> & { chapter: ChapterId }) {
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
  // Inner walls: same look, drawn only while shards are apart; pushed back in depth so they never seam the surface.
  const walls = useMemo(() => {
    const m = material.clone()
    m.polygonOffset = true
    m.polygonOffsetFactor = 2
    m.polygonOffsetUnits = 2
    return m
  }, [material])
  const key = useRef<THREE.DirectionalLight>(null!)
  const rim = useRef<THREE.DirectionalLight>(null!)
  const ambient = useRef<THREE.AmbientLight>(null!)
  const stone = useMemo(() => new THREE.Color(), [])
  const glass = useMemo(() => new THREE.Color(), [])
  const keyLit = useMemo(() => new THREE.Color(), [])
  const keyDim = useMemo(() => new THREE.Color(), [])
  const shards = useMemo(() => {
    const { whole, shards: list } = buildShards(tier === 'lite' ? 7 : 12)
    const solid = new THREE.Mesh(whole, material)
    solid.updateMorphTargets()
    return {
      solid,
      list: list.map((s, i) => {
        const mesh = new THREE.Mesh(s.geometry, [material, walls])
        mesh.updateMorphTargets()
        const h = (n: number) => {
          const x = Math.sin((i + 1) * n * 91.7) * 43758.5
          return x - Math.floor(x)
        }
        // Orbit target: flattened toward a tilted ring so shards circle the centre instead of exploding.
        const ring = new THREE.Vector3(s.dir.x, s.dir.y * 0.45, s.dir.z).normalize().multiplyScalar(0.75 + 0.35 * h(1))
        const axis = new THREE.Vector3(h(2) - 0.5, h(3) - 0.5, h(4) - 0.5).normalize()
        return {
          mesh,
          ring,
          axis,
          phase: h(5) * Math.PI * 2,
          speed: 0.4 + 0.4 * h(6),
        }
      }),
    }
  }, [tier, material, walls])
  useEffect(
    () => () => [shards.solid, ...shards.list.map((s) => s.mesh)].forEach((m) => m.geometry.dispose()),
    [shards],
  )

  const centre = useMemo(() => new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), material), [material])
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

  // Easter egg: five quick clicks on the stone. The canvas sits behind the page, so listen on the window and
  // hit-test against the stone's placement; links, buttons and the inspect panel never count.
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
      // The circle is a deliberate approximation of the stone's silhouette.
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
  const meshes = useMemo(() => [shards.solid, ...shards.list.map((s) => s.mesh)], [shards])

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

    // Material: rough dim stone -> cut glass.
    material.roughness = p.roughness
    material.transmission = Math.max(0.001, p.transmission * look.transmission)
    material.clearcoat = 0.15 + 0.85 * (1 - p.roughness)
    material.color.lerpColors(stone, glass, Math.min(1, p.transmission / 0.6))
    for (const k of SYNCED) walls[k] = material[k]
    walls.color.copy(material.color)
    walls.attenuationColor.copy(material.attenuationColor)
    const apart = spread > 0.002 // swap to the solid only once shards are sub-pixel from home
    shards.solid.visible = !apart
    for (const s of shards.list) s.mesh.visible = apart
    centre.visible = apart
    key.current.intensity = look.key.intensity * (0.5 + 0.5 * p.light)
    // Dusk colour arrives with the cut: neutral key and almost no rim on the uncut stone.
    const dusk = Math.min(1, Math.max(0, (p.light - 0.4) / 0.6)) // 0 at Origin, 1 from Projects on
    key.current.color.lerpColors(keyDim, keyLit, dusk)
    rim.current.intensity = look.rim.intensity * dusk * dusk
    ambient.current.intensity = look.ambient * (0.5 + 0.5 * p.light)
    for (const m of meshes) m.morphTargetInfluences![0] = p.detail
    // Scene-wide: the renderer uses scene.environmentIntensity for scene.environment (material.envMapIntensity is ignored).
    state.scene.environmentIntensity = look.env * p.light

    // Motion: slow turn, pointer tilt, shards orbit the centre and always come home at spread 0.
    spin.current.rotation.y = POSE.turnY + L.time * (0.12 + 0.18 * p.spread)
    if (tier === 'full') {
      L.tx = damp(L.tx, pointer.current.y * 0.12, 2.5, dt)
      L.ty = damp(L.ty, pointer.current.x * 0.18, 2.5, dt)
    }
    tilt.current.rotation.set(POSE.tiltX + L.tx, L.ty, POSE.tiltZ)
    shards.list.forEach((s, i) => {
      const bob = 0.06 * Math.sin(L.time * s.speed + s.phase)
      s.mesh.position.copy(s.ring).multiplyScalar(spread)
      s.mesh.position.y += bob * spread
      s.mesh.quaternion.setFromAxisAngle(s.axis, spread * (0.5 + 0.35 * Math.sin(L.time * s.speed * 0.7 + i)))
    })
    centre.rotation.y = -L.time * 0.3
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
            <primitive object={shards.solid} />
            {shards.list.map((s, i) => (
              <primitive key={i} object={s.mesh} />
            ))}
            <primitive object={centre} />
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
        <Crystal tier={tier} theme={theme} t={t} chapter={shown} />
      </Canvas>
    </div>
  )
}
