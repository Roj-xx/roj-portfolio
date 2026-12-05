import type { BufferGeometry } from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { makeSigil } from './sigil'

/** The Core's 24 parts (cross + letter strokes, same index as the form layouts), each centred on itself so a pose turns it in place; smooth like the hero, crisp on the 90 degree edges. */
export function makeParts(): BufferGeometry[] {
  return makeSigil().map((g) => toCreasedNormals(g.center(), Math.PI / 4))
}
