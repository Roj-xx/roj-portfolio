import { useEffect, useState } from 'react'

// Shared with CoreScene (no three.js here: this file is in the entry chunk).

const P = (1 + Math.sqrt(5)) / 2
const RAW = [-1, P, 0, 1, P, 0, -1, -P, 0, 1, -P, 0, 0, -1, P, 0, 1, P, 0, -1, -P, 0, 1, -P, P, 0, -1, P, 0, 1, -P, 0, -1, -P, 0, 1]
/** Icosahedron faces (same order as three's IcosahedronGeometry), wound counter-clockwise from outside. */
export const ICO_FACES = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
]
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}
/** The 12 corners of the uncut stone: unit icosahedron, each corner pushed in or out a little. */
export const ROUGH_CORNERS: [number, number, number][] = Array.from({ length: 12 }, (_, i) => {
  const [x, y, z] = RAW.slice(i * 3, i * 3 + 3)
  const k = (0.88 + 0.2 * hash(i)) / Math.hypot(x, y, z)
  return [x * k, y * k, z * k]
})

/** Resting pose: tilt (x, z), turn (y) and vertical stretch, shared by the scene and the silhouette. */
export const POSE = { tiltX: 0.32, tiltZ: 0.1, turnY: 0.6, stretch: 1.2 }

/** Where The Core sits on screen, in CSS px: centre and radius. Desktop: right of the copy column. */
export function corePlacement(w: number, h: number) {
  if (w >= 768) return { x: w * 0.76, y: h * 0.5, r: Math.min(h * 0.22, w * 0.13) }
  return { x: w * 0.72, y: Math.max(h * 0.2, 150), r: Math.min(w * 0.17, 80) }
}

type V = [number, number, number]
function posed([x, y, z]: V): V {
  y *= POSE.stretch
  const [cy, sy, cx, sx, cz, sz] = [POSE.turnY, POSE.turnY, POSE.tiltX, POSE.tiltX, POSE.tiltZ, POSE.tiltZ].map((a, i) =>
    i % 2 ? Math.sin(a) : Math.cos(a),
  )
  ;[x, z] = [x * cy + z * sy, -x * sy + z * cy] // Ry
  ;[x, y] = [x * cz - y * sz, x * sz + y * cz] // Rz
  ;[y, z] = [y * cx - z * sx, y * sx + z * cx] // Rx
  return [x, y, z]
}

const LIGHT: V = [-0.45, 0.65, 0.6]
const facets = ICO_FACES.map((f) => {
  const [a, b, c] = f.map((i) => posed(ROUGH_CORNERS[i]))
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const len = Math.hypot(n[0], n[1], n[2])
  const lit = (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / len / Math.hypot(...LIGHT)
  return { front: n[2] > 0, lit, d: [a, b, c].map((p) => `${p[0].toFixed(3)},${(-p[1]).toFixed(3)}`).join(' ') }
}).filter((f) => f.front)

function useViewport() {
  const [s, set] = useState(() => [innerWidth, innerHeight])
  useEffect(() => {
    const on = () => set([innerWidth, innerHeight])
    addEventListener('resize', on)
    return () => removeEventListener('resize', on)
  }, [])
  return s
}

/** CSS/SVG stand-in for The Core: while the scene loads, without WebGL, and after context loss. */
export default function Silhouette({ hidden = false, at = corePlacement }: { hidden?: boolean; at?: typeof corePlacement }) {
  const [w, h] = useViewport()
  const { x, y, r } = at(w, h)
  const box = r * 1.5
  return (
    <svg
      data-testid="core-silhouette"
      viewBox="-1.5 -1.5 3 3"
      className={`absolute ${hidden ? 'invisible opacity-0 transition-[opacity,visibility] duration-700' : 'opacity-100'}`}
      style={{ left: x - box, top: y - box, width: box * 2, height: box * 2 }}
    >
      {facets.map((f, i) => (
        <polygon
          key={i}
          points={f.d}
          fill="var(--fg)"
          fillOpacity={0.03 + 0.07 * Math.max(0, f.lit)}
          stroke="var(--muted)"
          strokeOpacity={0.35}
          strokeWidth={0.012}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}
