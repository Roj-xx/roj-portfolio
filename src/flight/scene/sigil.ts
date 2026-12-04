import { ExtrudeGeometry, Shape, Vector2, type BufferGeometry } from 'three'
import { LETTER_HALF, SIGIL_LETTERS, SIGIL_PATH } from '../sigilData'

export { SIGIL_LETTERS, SIGIL_PATH, sigilSvgPath } from '../sigilData'

type Pt = readonly [number, number]

// shortcut: no bevel (the brief asked bevelSegments: 1), since a bevel triples side triangles and the sigil must stay under 400; add it back only if letters get fewer segments.
const extrude = (pts: ReadonlyArray<Pt>, depth: number) =>
  new ExtrudeGeometry(new Shape(pts.map(([x, y]) => new Vector2(x, y))), { depth, bevelEnabled: false }).translate(0, 0, -depth / 2) // front cap at +z

/** One letter stroke segment as a prism, ends pushed out by the half-width so joints fill as square facets. */
function segment([ax, ay]: Pt, [bx, by]: Pt, depth: number) {
  const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l * LETTER_HALF, dy = (by - ay) / l * LETTER_HALF
  return extrude([[ax - dx + dy, ay - dy - dx], [bx + dx + dy, by + dy - dx], [bx + dx - dy, by + dy + dx], [ax - dx - dy, ay - dy + dx]], depth)
}

/** Hero silhouette: the sigil, a solid cross plus one prism per letter stroke, so the shards read as pieces. Centred, front +z, non-indexed. */
export function makeSigil(depth = 0.5): BufferGeometry[] {
  const parts = [extrude(SIGIL_PATH, depth)]
  const seen = new Set<string>()
  for (const pts of Object.values(SIGIL_LETTERS)) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1].join(), b = pts[i].join()
      if (seen.has(a + '|' + b) || seen.has(b + '|' + a)) continue // retraced stroke, already built
      seen.add(a + '|' + b)
      parts.push(segment(pts[i - 1], pts[i], depth))
    }
  }
  return parts
}

/** A small spearhead prism, the same flared tip as the sigil's arms, for debris, nav markers and relics. */
export function makeFacet(): BufferGeometry {
  return extrude([[0, 0.3], [0.11, 0.06], [0.05, 0.02], [0.05, -0.22], [-0.05, -0.22], [-0.05, 0.02], [-0.11, 0.06]], 0.1)
}
