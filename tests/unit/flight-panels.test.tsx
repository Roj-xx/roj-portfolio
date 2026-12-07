import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Rail from '../../src/flight/Rail'
import OriginPanel from '../../src/flight/panels/OriginPanel'
import ProjectsPanel from '../../src/flight/panels/ProjectsPanel'
import ExperiencePanel from '../../src/flight/panels/ExperiencePanel'
import HonoursPanel from '../../src/flight/panels/HonoursPanel'
import ContactPanel from '../../src/flight/panels/ContactPanel'
import { applySections } from '../../src/flight/scrollDriver'
import { panelEls, resetFlightUI, scroll, setUI } from '../../src/flight/store'

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])'
// jsdom ignores `inert`, so Tab order = focusable elements outside any [inert] subtree.
const tabOrder = (root: ParentNode) =>
  [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.closest('[inert]'))

function Harness() {
  return (
    <div>
      <Rail />
      <main>
        <OriginPanel /><ProjectsPanel /><ExperiencePanel /><HonoursPanel /><ContactPanel />
      </main>
    </div>
  )
}

beforeEach(() => resetFlightUI())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('flight panels', () => {
  it('only the current stop panel is not inert', () => {
    const { container } = render(<Harness />)
    const panels = [...container.querySelectorAll<HTMLElement>('main > section')]
    expect(panels).toHaveLength(5)
    expect(panels.map((p) => p.hasAttribute('inert'))).toEqual([true, true, true, true, true]) // stop 0 = hero
    act(() => setUI({ stop: 2 }))
    expect(panels.map((p) => p.hasAttribute('inert'))).toEqual([true, false, true, true, true])
    expect(panels[1]).toHaveAttribute('aria-hidden', 'false')
    expect(panels[0]).toHaveAttribute('aria-hidden', 'true')
  })

  it('cards contain no heading', () => {
    const { container } = render(<Harness />)
    expect(container.querySelector('.card h3')).toBeNull()
  })

  it('registers panel elements and starts hidden', () => {
    const { container } = render(<Harness />)
    expect(panelEls.slice(0, 5).every(Boolean)).toBe(true)
    expect(container.querySelector<HTMLElement>('main > section')!.style.visibility).toBe('hidden')
  })

  it('Tab order is the rail, then the active panel only', () => {
    const { container } = render(<Harness />)
    act(() => setUI({ stop: 2 })) // Origin has no controls; Projects does
    const order = tabOrder(container)
    const rail = container.querySelector('nav')!
    const active = container.querySelectorAll('main > section')[1]
    const railCount = tabOrder(rail).length
    expect(railCount).toBeGreaterThanOrEqual(6) // 5 chapters + resume + theme
    expect(order.slice(0, railCount).every((el) => rail.contains(el))).toBe(true)
    expect(order.slice(railCount).every((el) => active.contains(el))).toBe(true)
    expect(order.length).toBeGreaterThan(railCount)
  })

  it('Origin heading is the rotating line with the kicker', () => {
    render(<Harness />)
    expect(screen.getAllByRole('heading', { level: 2, hidden: true })[0]).toHaveTextContent(/^I build/)
    expect(screen.getByText('I · The Spark · Origin')).toBeInTheDocument()
  })

  it('rail marks the current chapter', () => {
    render(<Rail />)
    act(() => setUI({ stop: 3 }))
    const cur = document.querySelectorAll('[aria-current="true"]')
    expect(cur).toHaveLength(1)
    expect(cur[0]).toHaveTextContent('Experience')
    // Portrait hides the titles and keeps only the diamonds: the name must not depend on the visible span.
    expect(screen.getByRole('button', { name: 'Experience' })).toBe(cur[0])
  })

  it('a section is shown with the scroll driver visibility', () => {
    render(<Harness />)
    scroll.vis = [0, 1, 0.3, 0, 0]
    applySections()
    expect(panelEls[1]!.style.visibility).toBe('visible')
    expect(panelEls[1]!.style.getPropertyValue('--v')).toBe('1')
    expect(panelEls[1]!.style.getPropertyValue('--rv')).toBe('1')
    expect(panelEls[1]!.style.getPropertyValue('--pe')).toBe('auto')
    expect(panelEls[2]!.style.visibility).toBe('visible')
    expect(panelEls[2]!.style.getPropertyValue('--pe')).toBe('none') // under half shown: no clicks yet
    expect(panelEls[0]!.style.visibility).toBe('hidden')
  })

  it('reduced motion: the section still fades, its reveal is complete at once', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    render(<Harness />)
    scroll.vis = [0, 0, 0.3, 0, 0]
    applySections()
    expect(panelEls[2]!.style.getPropertyValue('--v')).toBe('0.3')
    expect(panelEls[2]!.style.getPropertyValue('--rv')).toBe('1')
  })

  it('no skill filter; a role button toggles its detail', () => {
    render(<Harness />)
    expect(screen.queryAllByRole('button', { hidden: true }).some((b) => b.hasAttribute('aria-pressed'))).toBe(false)
    const role = screen.getAllByRole('button', { hidden: true }).find((b) => b.hasAttribute('aria-expanded'))!
    act(() => role.click())
    expect(role).toHaveAttribute('aria-expanded', 'true')
    act(() => role.click())
    expect(role).toHaveAttribute('aria-expanded', 'false')
  })
})
