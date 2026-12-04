import { useEffect, useState } from 'react'
import { LETTER_HALF, sigilCrossD, sigilLettersD } from '../flight/sigilData'

// Shared with CoreScene (no three.js here: this file is in the entry chunk).

/** Resting pose: tilt (x, z), turn (y) and vertical stretch, shared by the scene and the silhouette. */
export const POSE = { tiltX: 0.32, tiltZ: 0.1, turnY: 0.6, stretch: 1.2 }

/** The sigil spans about ±2; this brings it to the old radius-1 Core's footprint (1 unit = corePlacement r). */
export const SIGIL_SCALE = 0.55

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

// The sigil is flat, so the pose projects it by a 2D linear map: where its x and y axes land on screen (SVG y is down, and the path d is already y-flipped).
const [ex, ey] = [posed([SIGIL_SCALE, 0, 0]), posed([0, SIGIL_SCALE, 0])]
const POSED = `matrix(${[ex[0], -ex[1], -ey[0], ey[1]].map((v) => v.toFixed(4)).join(' ')} 0 0)`
const CROSS = sigilCrossD()
const LETTERS = sigilLettersD()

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
/** `transform` maps sigil units into the r-unit viewBox; the default is the flat-page Core's pose. */
export default function Silhouette({
  hidden = false,
  at = corePlacement,
  transform = POSED,
}: {
  hidden?: boolean
  at?: typeof corePlacement
  transform?: string
}) {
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
      <g transform={transform} stroke="var(--accent)" strokeLinejoin="round">
        <path d={CROSS} fill="var(--accent)" fillOpacity={0.16} strokeOpacity={0.55} strokeWidth={0.03} />
        <path d={LETTERS} fill="none" strokeOpacity={0.45} strokeWidth={2 * LETTER_HALF} strokeLinecap="round" />
      </g>
    </svg>
  )
}
