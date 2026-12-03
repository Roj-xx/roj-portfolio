import { BoxGeometry, CylinderGeometry, IcosahedronGeometry, Matrix4, OctahedronGeometry, Quaternion, Vector3, type BufferGeometry } from 'three'

/** Hero silhouette: a low-poly gamepad. Swap this one function to change what the shards assemble into. */
export function makeGamepad(): BufferGeometry[] {
  const part = (g: BufferGeometry, p: [number, number, number], s: [number, number, number] = [1, 1, 1], rz = 0) => {
    g = g.index ? g.toNonIndexed() : g
    g.applyMatrix4(new Matrix4().compose(new Vector3(...p), new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), rz), new Vector3(...s)))
    return g
  }
  return [
    part(new IcosahedronGeometry(1, 1), [0, 0.1, 0], [1.9, 0.75, 0.5]),
    part(new IcosahedronGeometry(1, 1), [-1.45, -0.6, 0], [0.65, 1.05, 0.5], 0.3),
    part(new IcosahedronGeometry(1, 1), [1.45, -0.6, 0], [0.65, 1.05, 0.5], -0.3),
    part(new BoxGeometry(0.62, 0.2, 0.2), [-1.0, 0.2, 0.66]),
    part(new BoxGeometry(0.2, 0.62, 0.2), [-1.0, 0.2, 0.66]),
    part(new OctahedronGeometry(0.2, 0), [1.0, 0.5, 0.68]),
    part(new OctahedronGeometry(0.2, 0), [1.0, -0.1, 0.68]),
    part(new OctahedronGeometry(0.2, 0), [0.7, 0.2, 0.68]),
    part(new OctahedronGeometry(0.2, 0), [1.3, 0.2, 0.68]),
    part(new CylinderGeometry(0.22, 0.26, 0.3, 6).rotateX(Math.PI / 2), [-0.45, -0.35, 0.66]),
    part(new CylinderGeometry(0.22, 0.26, 0.3, 6).rotateX(Math.PI / 2), [0.45, -0.35, 0.66]),
  ]
}

export type Shards = { n: number; rel: Float32Array; cen: Float32Array; off: Float32Array; axis: Float32Array; ang: Float32Array; delay: Float32Array }

const hash = (i: number, k: number) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s) } // deterministic: same scatter every load

/** Split the parts into independent triangles, each with a scatter pose and an assembly delay (lowest first, so it builds upward). */
export function makeShards(parts: BufferGeometry[]): Shards {
  const pos = parts.flatMap((g) => Array.from(g.attributes.position.array as ArrayLike<number>))
  const n = Math.floor(pos.length / 9)
  const s: Shards = { n, rel: new Float32Array(n * 9), cen: new Float32Array(n * 3), off: new Float32Array(n * 3), axis: new Float32Array(n * 3), ang: new Float32Array(n), delay: new Float32Array(n) }
  let minY = Infinity, maxY = -Infinity
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < 3; a++) {
      const c = (pos[i * 9 + a] + pos[i * 9 + 3 + a] + pos[i * 9 + 6 + a]) / 3
      s.cen[i * 3 + a] = c
      for (let v = 0; v < 3; v++) s.rel[i * 9 + v * 3 + a] = pos[i * 9 + v * 3 + a] - c
    }
    minY = Math.min(minY, s.cen[i * 3 + 1]); maxY = Math.max(maxY, s.cen[i * 3 + 1])
  }
  for (let i = 0; i < n; i++) {
    const dir = new Vector3(hash(i, 1) - 0.5, hash(i, 2) - 0.5, hash(i, 3) - 0.5).normalize().multiplyScalar(9 + hash(i, 4) * 14)
    s.off.set([dir.x, dir.y, dir.z], i * 3)
    const ax = new Vector3(hash(i, 5) - 0.5, hash(i, 6) - 0.5, hash(i, 7) - 0.5).normalize()
    s.axis.set([ax.x, ax.y, ax.z], i * 3)
    s.ang[i] = (2 + hash(i, 8) * 4) * Math.PI
    s.delay[i] = ((s.cen[i * 3 + 1] - minY) / (maxY - minY || 1)) * 0.45 + hash(i, 9) * 0.25
  }
  return s
}

const q = new Quaternion(), ax = new Vector3(), v = new Vector3()
const ease = (u: number) => 1 - (1 - u) ** 3

/** Write every triangle's vertices for assembly progress `asm` in 0..1 (0 scattered, 1 assembled). */
export function writeShards(s: Shards, out: Float32Array, asm: number) {
  for (let i = 0; i < s.n; i++) {
    const e = ease(Math.min(1, Math.max(0, (asm * 1.4 - s.delay[i] * 0.4) / 1)))
    q.setFromAxisAngle(ax.fromArray(s.axis, i * 3), s.ang[i] * (1 - e))
    const k = 0.25 + 0.75 * e
    for (let a = 0; a < 3; a++) {
      v.fromArray(s.rel, i * 9 + a * 3).multiplyScalar(k).applyQuaternion(q)
      out[i * 9 + a * 3] = v.x + s.cen[i * 3] * e + s.off[i * 3] * (1 - e)
      out[i * 9 + a * 3 + 1] = v.y + s.cen[i * 3 + 1] * e + s.off[i * 3 + 1] * (1 - e)
      out[i * 9 + a * 3 + 2] = v.z + s.cen[i * 3 + 2] * e + s.off[i * 3 + 2] * (1 - e)
    }
  }
}
