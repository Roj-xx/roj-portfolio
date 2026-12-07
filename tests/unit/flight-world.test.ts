import { describe, expect, it } from 'vitest'
import { worldItems } from '../../src/flight/scene/World'

describe('worldItems', () => {
  it('has 6 gates, 600 motes, no wire spheres', () => {
    const w = worldItems()
    expect(w.gates.length).toBe(6)
    expect(w.motes.length).toBe(600 * 3)
    expect((w as Record<string, unknown>).monos).toBeUndefined()
  })
  it('lite tier uses 250 motes', () => {
    expect(worldItems(true).motes.length).toBe(250 * 3)
  })
})
