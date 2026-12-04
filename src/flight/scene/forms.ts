import { EdgesGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { makeSigil } from './sigil'

/** Which form each stop shows: hero + Origin = outline, Projects = extruded, Experience = deeper, Contact = full. */
export const FORM_OF = [0, 0, 1, 2, 3]

/** Sigil extrusion depth per stage. */
const DEPTHS = [0.15, 0.5, 0.8, 1.1]
/** Sigil spans about ±2; the old Core was radius ~1.25, so shrink to keep the same visual size. */
const SCALE = 0.65

/** The four Core shapes (the sigil, thin to full) and their edge lines. */
export function makeForms(): { geos: BufferGeometry[]; edges: BufferGeometry[] } {
  const geos = DEPTHS.map((d) => {
    const g = mergeGeometries(makeSigil(d))
    g.scale(SCALE, SCALE, SCALE)
    return g
  })
  return { geos, edges: geos.map((g) => new EdgesGeometry(g, 1)) }
}
