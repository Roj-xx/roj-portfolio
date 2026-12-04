import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BufferGeometry, Float32BufferAttribute, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import type { WorldPalette } from '../palette'
import { inkDraw, routePoints } from '../route'
import { reducedMotion } from '../reveal'
import { shared } from './Rig'

const N = 240 // route samples
const SIDES = 6 // tube cross-section
const R0 = 0.02, R1 = 0.12 // radius at the hero, at the last stop
const AHEAD = 0.7 // the ink runs this far (in stops) in front of the camera
const DROP = 1.6 // the camera rides the route itself, so the line runs this far below it, never around the lens

/** A tube whose radius grows along the route: one ring of SIDES vertices per route point. */
function taperedTube(pts: Vector3[]) {
  const pos: number[] = [], idx: number[] = []
  const t = new Vector3(), a = new Vector3(), b = new Vector3()
  pts.forEach((p, k) => {
    t.subVectors(pts[Math.min(k + 1, N - 1)], pts[Math.max(k - 1, 0)]).normalize()
    a.crossVectors(t, Math.abs(t.y) > 0.99 ? b.set(1, 0, 0) : b.set(0, 1, 0)).normalize()
    b.crossVectors(t, a)
    const r = R0 + (R1 - R0) * (k / (N - 1))
    for (let s = 0; s < SIDES; s++) {
      const th = (s / SIDES) * Math.PI * 2
      pos.push(p.x + r * (Math.cos(th) * a.x + Math.sin(th) * b.x), p.y + r * (Math.cos(th) * a.y + Math.sin(th) * b.y), p.z + r * (Math.cos(th) * a.z + Math.sin(th) * b.z))
    }
    if (k < N - 1)
      for (let s = 0; s < SIDES; s++) {
        const i = k * SIDES + s, j = k * SIDES + ((s + 1) % SIDES)
        idx.push(i, i + SIDES, j, j, i + SIDES, j + SIDES)
      }
  })
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(pos, 3)).setIndex(idx)
}

/** The copper line drawn along the camera route as you scroll; a pure function of shared.c, so it retracts on the way back. */
export default function InkRoute({ pal, lite }: { pal: WorldPalette; lite: boolean }) {
  const obj = useMemo(() => {
    const pts = routePoints(N).map((p) => p.setY(p.y - DROP))
    if (lite) return new Line(new BufferGeometry().setFromPoints(pts), new LineBasicMaterial({ color: pal.ink }))
    return new Mesh(taperedTube(pts), new MeshBasicMaterial({ color: pal.ink, toneMapped: false }))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- colour is applied in the effect below
  }, [lite])
  obj.raycast = () => {} // never hides or steals a panel click
  obj.frustumCulled = false
  const shown = useRef(-1)
  useEffect(() => {
    shown.current = -1 // new object (tier switch) needs its draw range set again
    ;(obj.material as MeshBasicMaterial).color.set(pal.ink)
  }, [obj, pal.ink])
  useEffect(() => () => { obj.geometry.dispose(); (obj.material as MeshBasicMaterial).dispose() }, [obj])
  const still = useRef(reducedMotion())
  useFrame(() => {
    const m = still.current ? N : inkDraw(shared.c + AHEAD, N)
    if (m === shown.current) return
    shown.current = m
    // Lite: vertices. Full: whole segments only (a segment is SIDES*6 indices), so a partial one never shows.
    obj.geometry.setDrawRange(0, lite ? m : Math.max(0, m - 1) * SIDES * 6)
  })
  return <primitive object={obj} />
}
