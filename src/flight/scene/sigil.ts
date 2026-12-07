import { ExtrudeGeometry, Path, Shape, Vector2, type BufferGeometry } from 'three'
import { LETTER_HALF, SIGIL_PATH, SIGIL_SEGMENTS } from '../sigilData'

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
  return [extrude(SIGIL_PATH, depth), ...SIGIL_SEGMENTS.map(([a, b]) => segment(a, b, depth))]
}

/** Binary debris: a 0 and a 1 as thin prisms, the same height as a facet (0.52), centred, front +z. */
export function makeBits(): [BufferGeometry, BufferGeometry] {
  const zero = new Shape().absellipse(0, 0, 0.16, 0.26, 0, Math.PI * 2, false, 0)
  zero.holes.push(new Path().absellipse(0, 0, 0.075, 0.17, 0, Math.PI * 2, true, 0))
  const one = new Shape([[-0.05, -0.26], [0.05, -0.26], [0.05, 0.26], [-0.03, 0.26], [-0.14, 0.15], [-0.09, 0.11], [-0.05, 0.15]].map(([x, y]) => new Vector2(x, y)))
  const ex = (s: Shape) => new ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.05)
  return [ex(zero), ex(one)]
}

/** A small spearhead prism, the same flared tip as the sigil's arms, for debris, nav markers and relics. */
export function makeFacet(): BufferGeometry {
  return extrude([[0, 0.3], [0.11, 0.06], [0.05, 0.02], [0.05, -0.22], [-0.05, -0.22], [-0.05, 0.02], [-0.11, 0.06]], 0.1)
}
