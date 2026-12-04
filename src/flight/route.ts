import { CubicBezierCurve3, LineCurve3, Vector3 } from 'three'

const V = (x: number, y: number, z: number) => new Vector3(x, y, z)
const UP = V(0, 1, 0)

// Stop 0 is the hero (the Core alone); 1-5 are the chapters.
export const STOPS = [
  { at: V(-4, 2, 46), dir: V(0.1, -0.05, -1), panel: [0, 0], core: [0, 0.2] },
  { at: V(0, 0, 0), dir: V(0, 0, -1), panel: [-3.1, 0.2], core: [3.2, 0.1] },
  { at: V(22, 5, -38), dir: V(0.75, 0.12, -1), panel: [0, -0.9], core: [3.9, 2.9] },
  { at: V(14, -7, -86), dir: V(-0.8, -0.2, -1), panel: [3.1, 0.1], core: [-3.4, -0.6] },
  { at: V(-8, -1, -124), dir: V(-0.3, 0.25, -1), panel: [-3.0, 0], core: [3.2, 0.4] },
  { at: V(8, 4, -166), dir: V(0.55, 0.1, -1), panel: [-2.8, 0], core: [3.0, 0.3] },
].map((s) => ({ ...s, dir: s.dir.clone().normalize() }))
export const LAST = STOPS.length - 1
export const CAM_GAP = 9 // camera parks this far in front of a panel
const HANDLE = 20 // how wide the turns are
const START = STOPS[0].at.clone().addScaledVector(STOPS[0].dir, -70) // warp-in origin

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10)
export const right = (d: Vector3) => new Vector3().crossVectors(d, UP).normalize()
export const frameUp = (d: Vector3) => new Vector3().crossVectors(right(d), d).normalize()
export const local = (i: number, x: number, y: number, fwd: number) => {
  const s = STOPS[i]
  return s.at.clone().addScaledVector(right(s.dir), x).addScaledVector(frameUp(s.dir), y).addScaledVector(s.dir, fwd)
}

const curves = STOPS.slice(0, -1).map((a, i) => {
  const b = STOPS[i + 1]
  return new CubicBezierCurve3(a.at, a.at.clone().addScaledVector(a.dir, HANDLE), b.at.clone().addScaledVector(b.dir, -HANDLE), b.at)
})
const intro = new LineCurve3(START, STOPS[0].at)

/** Path parameter c in [-1, LAST]: integers are stops; [-1,0] is the warp-in; beyond LAST is open space. */
export function pathAt(c: number, pos: Vector3, fwd: Vector3) {
  if (c < 0) { intro.getPoint(smoother(c + 1), pos); fwd.copy(STOPS[0].dir); return }
  const last = STOPS[LAST]
  if (c > curves.length) { pos.copy(last.at).addScaledVector(last.dir, (c - curves.length) * 40); fwd.copy(last.dir); return }
  const i = Math.min(Math.floor(c), curves.length - 1)
  const u = clamp(c - i)
  curves[i].getPoint(u, pos); curves[i].getTangent(u, fwd).normalize()
}

/** Eased path parameter for scroll progress p in 0..1. */
export const targetC = (p: number) => { const f = clamp(p) * LAST; const i = Math.min(Math.floor(f), LAST - 1); return i + smoother(f - i) }
export const stopForProgress = (p: number) => Math.round(clamp(p) * LAST)

/** Portrait (phone): the chapter panel fills the screen below this fraction of its height (PanelDriver, flight.css). */
export const PORTRAIT_BAND_TOP = 0.15
/** Portrait Core for stops 1-5: shrunk by `fit` and parked in the strip above the panel, a little left of centre
 *  (between the relic HUD on the left and the Contact whisper pinned top-right). x, y in the stop's frame at CAM_GAP + 1.5. */
export const PORTRAIT_CORE = { x: -0.55, y: 4.63, fit: 0.48 }
/** Size factor for the Core and everything orbiting it. */
export const coreFit = (portrait: boolean) => (portrait ? PORTRAIT_CORE.fit : 1)
/** The portrait Core's spot for a camera at `cam` looking along `fwd`: fixed on screen, so it stays in its strip mid-flight too. */
export const portraitCore = (cam: Vector3, fwd: Vector3, out = new Vector3()) =>
  out.copy(cam).addScaledVector(right(fwd), PORTRAIT_CORE.x).addScaledVector(frameUp(fwd), PORTRAIT_CORE.y).addScaledVector(fwd, CAM_GAP + 1.5)
export const coreSpot = (i: number, portrait: boolean) => {
  if (i === 0) return local(0, 0, 0.2, CAM_GAP + 1.5)
  const c = STOPS[i].core
  return portrait ? portraitCore(STOPS[i].at, STOPS[i].dir) : local(i, c[0], c[1], CAM_GAP + 1.5)
}
/** Where chapter panel `chapter` (0-based, i.e. stop chapter+1) sits. */
export const panelSpot = (chapter: number, portrait: boolean) => {
  const s = STOPS[chapter + 1]
  return local(chapter + 1, portrait ? 0 : s.panel[0], portrait ? -0.9 : s.panel[1], CAM_GAP)
}
export const heroFit = (portrait: boolean) => (portrait ? 0.42 : 1)

/** `n` evenly spaced (in c) points along the route from the hero (c = 0) to the last stop. */
export function routePoints(n: number): Vector3[] {
  const f = new Vector3()
  return Array.from({ length: n }, (_, k) => { const p = new Vector3(); pathAt((k / (n - 1)) * LAST, p, f); return p })
}
/** How many of the `n` route points are inked at path parameter c: 0 at the hero, n at the last stop. */
export const inkDraw = (c: number, n: number) => Math.round(clamp(c / LAST) * n)

/** Screen sign of nav marker k: [x, y], y > 0 is up. Order: top-left, top-right, bottom-right, bottom-left, then one below the sigil.
 *  On a narrow screen the top pair sits lower (clear of the hero hint) and the bottom one drops (clear of the two bottom corners). */
export const navCorner = (k: number, aspect = 1.6): [number, number] => {
  const narrow = aspect < 0.8
  return k === 4 ? [0, narrow ? -1.4 : -1] : [k === 0 || k === 3 ? -1 : 1, k < 2 ? (narrow ? 0.8 : 1) : -1]
}

/** World half-extent [x, y] of the nav-marker corners: x shrinks with a narrow aspect so the markers keep clear of the screen edge. */
export const navSpan = (aspect: number): [number, number] => [Math.min(5.4, 8.5 * aspect), 3.3]
