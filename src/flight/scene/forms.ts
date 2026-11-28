import { BufferAttribute, EdgesGeometry, IcosahedronGeometry, OctahedronGeometry, Vector3, type BufferGeometry } from 'three'

/** Which form each stop shows: hero + Origin = rock, Projects = crystal, Experience = guild, Contact = signal. */
export const FORM_OF = [0, 0, 1, 2, 3]

const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s) }

/** The four Core shapes and their edge lines. The rock is displaced by a hash of the position, so shared vertices stay closed. */
export function makeForms(): { geos: BufferGeometry[]; edges: BufferGeometry[] } {
  const rock = new IcosahedronGeometry(1.25, 1)
  const p = rock.attributes.position as BufferAttribute, v = new Vector3()
  for (let k = 0; k < p.count; k++) {
    v.fromBufferAttribute(p, k)
    v.multiplyScalar(0.7 + hash(+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)) * 0.6)
    p.setXYZ(k, v.x, v.y, v.z)
  }
  rock.computeVertexNormals()
  const crystal = new OctahedronGeometry(1, 0); crystal.scale(0.85, 1.8, 0.85)
  const geos = [rock, crystal, new IcosahedronGeometry(1.25, 0), new IcosahedronGeometry(1.3, 1)]
  return { geos, edges: geos.map((g) => new EdgesGeometry(g, 1)) }
}
