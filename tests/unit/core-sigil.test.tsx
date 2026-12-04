import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CHAPTERS } from '../../src/chapters'
import { CORE_KEYFRAMES, coreStateAt } from '../../src/core/state'
import Silhouette from '../../src/core/Silhouette'
import { sigilCrossD, sigilLettersD } from '../../src/flight/sigilData'

describe('flat-page Core is the sigil', () => {
  it('Silhouette draws the cross outline and the four letters, no icosahedron faces', () => {
    const { container } = render(<Silhouette />)
    const svg = container.querySelector('[data-testid=core-silhouette]')!
    expect(svg.querySelectorAll('polygon')).toHaveLength(0)
    const ds = [...svg.querySelectorAll('path')].map((p) => p.getAttribute('d'))
    expect(ds).toEqual([sigilCrossD(), sigilLettersD()])
  })
  it('the 3D sigil deepens per chapter like the flight Core stages', () => {
    expect(CHAPTERS.map((c) => CORE_KEYFRAMES[c.id].depth)).toEqual([0.15, 0.5, 0.8, 0.95, 1.1])
    const mid = coreStateAt(0.5).depth
    expect(mid).toBeGreaterThan(0.15)
    expect(mid).toBeLessThan(0.5)
    const ds = Array.from({ length: 31 }, (_, i) => coreStateAt(i / 10).depth)
    ds.slice(1).forEach((d, i) => expect(d).toBeGreaterThanOrEqual(ds[i]))
  })
})
