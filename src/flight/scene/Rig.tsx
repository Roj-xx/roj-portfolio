import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { dock } from '../dock'
import { frameUp, panelSpot, pathAt, right, STOPS, targetC } from '../route'
import { fx } from '../store'

const { damp, clamp } = MathUtils
const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10)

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
  const dockPos = useMemo(() => new Vector3(), [])
  const dockAmt = useRef(0)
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
    dockAmt.current = damp(dockAmt.current, dock.on ? 1 : 0, 3, dt)
    if (dockAmt.current > 0.001) {
      const d = STOPS[2].dir // 3.4 units in front of the card, on the Projects panel's plane
      dockPos.copy(panelSpot(1, innerWidth / innerHeight < 0.8)).addScaledVector(right(d), dock.ox).addScaledVector(frameUp(d), dock.oy).addScaledVector(d, -3.4)
      pos.lerp(dockPos, smoother(clamp(dockAmt.current, 0, 1)))
    }
    cam.position.copy(pos)
    shared.fwd.lerp(fwd, 1 - Math.exp(-6 * dt)).normalize()
    cam.lookAt(look.copy(pos).add(shared.fwd)) // no pointer sway: only debris reacts to the cursor
    const v = prev.distanceTo(pos) / Math.max(dt, 1e-3)
    prev.copy(pos)
    shared.speed = damp(shared.speed, v, 6, dt)
    const fov = 55 + Math.min(shared.speed * 0.3, 12) + fx.gold * 2
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = damp(cam.fov, fov, 5, dt); cam.updateProjectionMatrix() }
  }, -1) // first each frame (negative priority keeps R3F's own render): the phone Core is pinned to this frame's camera
  return null
}
