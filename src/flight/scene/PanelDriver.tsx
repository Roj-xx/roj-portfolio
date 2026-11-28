import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { CAM_GAP, panelSpot, STOPS } from '../route'
import { panelEls } from '../store'

const clamp = (v: number) => MathUtils.clamp(v, 0, 1)
export const UNITS_PER_PX = 0.0115 // 560px panel ≈ 6.4 world units
/** Per chapter, from the last frame: screen scale and fit-to-viewport factor (the inspect dock needs both). */
export const scales: number[] = []
export const fits: number[] = []
// shortcut: sizes are cached until the next resize; a panel whose content grows (role detail) can overflow a tiny screen until then.
const widths: number[] = [], heights: number[] = []

/** Panels are plain DOM projected from world space each frame: crisp, accessible, never tilted. */
export default function PanelDriver() {
  const v = useMemo(() => new Vector3(), [])
  const w3 = useMemo(() => new Vector3(), [])
  const camF = useMemo(() => new Vector3(), [])
  useEffect(() => {
    const reset = () => { widths.length = 0; heights.length = 0 } // the portrait media query changes panel sizes
    addEventListener('resize', reset)
    return () => removeEventListener('resize', reset)
  }, [])
  useFrame((state) => {
    const cam = state.camera as PerspectiveCamera
    const { width: W, height: H } = state.size
    const portrait = innerWidth / innerHeight < 0.8
    const pxPerUnitAt1 = H / (2 * Math.tan(MathUtils.degToRad(cam.fov / 2)))
    cam.getWorldDirection(camF)
    panelEls.forEach((el, i) => {
      if (!el) return
      w3.copy(panelSpot(i, portrait))
      const dz = v.copy(w3).sub(cam.position).dot(camF)
      const o = Math.min(clamp((36 - dz) / 18), clamp((dz - 1.2) / 4))
      if (o <= 0.001 || dz < 0.5) { el.style.visibility = 'hidden'; el.classList.remove('in'); return }
      v.copy(w3).project(cam)
      if (Math.abs(v.x) > 1.6 || Math.abs(v.y) > 1.6) { el.style.visibility = 'hidden'; return }
      const w = (widths[i] ||= el.offsetWidth), h = (heights[i] ||= el.offsetHeight)
      const atPark = (UNITS_PER_PX * pxPerUnitAt1) / CAM_GAP // screen scale when parked, before fitting
      const offY = (Math.abs(portrait ? -0.9 : STOPS[i + 1].panel[1]) * pxPerUnitAt1) / CAM_GAP // parked centre's offset from mid-screen
      const fit = (fits[i] = Math.min(1, (0.92 * W) / (w * atPark), (0.92 * (H - 2 * offY)) / (h * atPark)))
      const scale = (scales[i] = (UNITS_PER_PX * pxPerUnitAt1 * fit) / dz)
      el.style.visibility = 'visible'
      el.style.opacity = o.toFixed(3)
      el.style.pointerEvents = o > 0.5 ? 'auto' : 'none'
      el.style.transform = `translate3d(${(v.x * 0.5 * W).toFixed(1)}px,${(-v.y * 0.5 * H).toFixed(1)}px,0) translate(-50%,-50%) scale(${scale.toFixed(4)})`
      el.classList.toggle('in', dz < 22 && dz > 1.5)
    })
  })
  return null
}
