import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { pathAt, targetC } from '../route'
import { fx } from '../store'

const { damp, clamp } = MathUtils

/** Camera state the other scene parts read each frame. */
export const shared = { speed: 0, c: -1, fwd: new Vector3(0, 0, -1), hero: 1 }

/** Same progress the scroll driver uses for the current stop. */
export const scrollProgress = () => {
  const max = document.documentElement.scrollHeight - innerHeight
  return max > 0 ? clamp(scrollY / max, 0, 1) : 0
}

export default function Rig() {
  const pos = useMemo(() => new Vector3(), [])
  const fwd = useMemo(() => new Vector3(0, 0, -1), [])
  const look = useMemo(() => new Vector3(), [])
  const prev = useMemo(() => {
    // Deep link: a short warp into the target stop instead of flying through every chapter.
    shared.c = Math.max(-1, targetC(scrollProgress()) - 1)
    shared.speed = 0
    const p = new Vector3()
    pathAt(shared.c, p, shared.fwd)
    return p
  }, [])
  useFrame((state, dt) => {
    const cam = state.camera as PerspectiveCamera
    shared.c = damp(shared.c, targetC(scrollProgress()), shared.c < 0 ? 1.4 : 2.6, dt)
    shared.hero = clamp(1 - shared.c, 0, 1) // 1 at the hero stop, 0 from Origin on
    pathAt(shared.c, pos, fwd)
    cam.position.copy(pos)
    shared.fwd.lerp(fwd, 1 - Math.exp(-6 * dt)).normalize()
    cam.lookAt(look.copy(pos).add(shared.fwd)) // no pointer sway: only debris reacts to the cursor
    const v = prev.distanceTo(pos) / Math.max(dt, 1e-3)
    prev.copy(pos)
    shared.speed = damp(shared.speed, v, 6, dt)
    const fov = 55 + Math.min(shared.speed * 0.3, 12) + fx.gold * 2
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = damp(cam.fov, fov, 5, dt); cam.updateProjectionMatrix() }
  })
  return null
}
