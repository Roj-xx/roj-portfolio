import { describe, expect, it } from 'vitest'
import { makeShards, writeShards } from '../../src/flight/scene/shards'
import { makeSigil } from '../../src/flight/scene/sigil'

describe('hero sigil shards', () => {
  const s = makeShards(makeSigil())
  const out = new Float32Array(s.n * 9)
  it('has a few hundred triangles', () => { expect(s.n).toBeGreaterThan(200); expect(s.n).toBeLessThan(1200) })
  it('assembles exactly onto the source triangles at 1', () => {
    writeShards(s, out, 1)
    for (let i = 0; i < s.n; i++) for (let a = 0; a < 3; a++) expect(out[i * 9 + a]).toBeCloseTo(s.cen[i * 3 + a] + s.rel[i * 9 + a], 5)
  })
  it('is scattered away from the shape at 0 and stays finite', () => {
    writeShards(s, out, 0)
    expect(out.every(Number.isFinite)).toBe(true)
    expect(Math.hypot(out[0], out[1], out[2])).toBeGreaterThan(5)
  })
  it('writes unit normals for smooth shading', () => {
    const n = new Float32Array(s.n * 9); writeShards(s, out, 1, n)
    expect(Math.hypot(n[0], n[1], n[2])).toBeCloseTo(1, 4)
  })
})
