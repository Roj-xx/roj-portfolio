import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { CAM_GAP, panelSpot, STOPS } from '../route'
import { fits, scales, UNITS_PER_PX } from '../dock'
import { panelEls } from '../store'
import { panelReveal, reducedMotion } from '../reveal'

const clamp = (v: number) => MathUtils.clamp(v, 0, 1)
/** Portrait band the parked panel fills: below the relic HUD, above the log and rail row (px; flight.css max-height matches). */
const BAND_TOP = 50, BAND_BOTTOM = 120
/** Panel sizes, cached: reading offsetWidth/Height every frame would force layout. */
const widths: number[] = [], heights: number[] = []

/** Panels are plain DOM projected from world space each frame: crisp, accessible, never tilted. */
export default function PanelDriver() {
  const v = useMemo(() => new Vector3(), [])
  const w3 = useMemo(() => new Vector3(), [])
  const camF = useMemo(() => new Vector3(), [])
  useEffect(() => {
    const reset = () => { widths.length = 0; heights.length = 0 } // the portrait media query changes panel sizes
    addEventListener('resize', reset)
    // Content that grows (a role's detail, a late font) refits that panel. Transforms don't change offset sizes, so no loop.
    const ro = new ResizeObserver((es) => es.forEach((e) => { const i = panelEls.indexOf(e.target as HTMLElement); if (i >= 0) { widths[i] = 0; heights[i] = 0 } }))
    panelEls.forEach((el) => el && ro.observe(el))
    return () => { removeEventListener('resize', reset); ro.disconnect() }
  }, [])
  useFrame((state) => {
    const cam = state.camera as PerspectiveCamera
    const { width: W, height: H } = state.size
    const portrait = innerWidth / innerHeight < 0.8
    const pxPerUnitAt1 = H / (2 * Math.tan(MathUtils.degToRad(cam.fov / 2)))
    cam.getWorldDirection(camF)
    const still = reducedMotion()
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
      // Portrait readability floor: parked at 1 screen px per CSS px; the CSS width and max-height fit the band, and any
      // extra height scrolls inside the panel. Its centre moves to the middle of the band instead of the projected spot.
      const fit = (fits[i] = portrait ? 1 / atPark : Math.min(1, (0.92 * W) / (w * atPark), (H - 2 * offY - 16) / (h * atPark)))
      let scale = (UNITS_PER_PX * pxPerUnitAt1 * fit) / dz
      if (portrait && Math.abs(scale - 1) < 0.02) scale = 1 // parked: whole pixels, crisp text, full 44 px targets
      scales[i] = scale
      const dy = portrait ? (BAND_TOP - BAND_BOTTOM) / 2 - offY : 0
      el.style.visibility = 'visible'
      el.style.opacity = o.toFixed(3)
      el.style.pointerEvents = o > 0.5 ? 'auto' : 'none'
      el.style.transform = `translate3d(${(v.x * 0.5 * W).toFixed(1)}px,${(-v.y * 0.5 * H + dy).toFixed(1)}px,0) translate(-50%,-50%) scale(${scale.toFixed(4)})`
      el.classList.toggle('in', dz < 22 && dz > 1.5)
      el.style.setProperty('--rv', (still ? 1 : panelReveal(dz, CAM_GAP)).toFixed(3))
    })
  })
  return null
}
