import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { content } from '../../src/content'
import OriginPanel from '../../src/flight/panels/OriginPanel'
import ProjectsPanel from '../../src/flight/panels/ProjectsPanel'
import { goToStep } from '../../src/flight/scrollDriver'
import { getUI, resetFlightUI, setUI } from '../../src/flight/store'

vi.mock('../../src/flight/scrollDriver', async (orig) => ({ ...(await orig<typeof import('../../src/flight/scrollDriver')>()), goToStep: vi.fn() }))

// The section starts visibility:hidden (the scroll driver shows it), so accessible names compute empty: find buttons by label.
const btn = (label: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!
const slides = () => [...document.querySelectorAll<HTMLElement>('.slide')]

beforeEach(() => {
  resetFlightUI()
  vi.mocked(goToStep).mockClear()
})
afterEach(() => {
  cleanup()
  document.body.style.overflow = ''
})

describe('flight sections', () => {
  it('Origin shows the six tech tiles and the line', () => {
    const { container } = render(<OriginPanel />)
    const tiles = [...container.querySelectorAll('.tile')]
    expect(tiles.map((t) => t.textContent)).toEqual(['React', 'TypeScript', 'Node.js', 'Flutter', 'Firebase', 'Unity'])
    expect(tiles.every((t) => t.tagName !== 'BUTTON' && t.querySelector('svg'))).toBe(true)
    expect(screen.getByText(content.origin.line)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, hidden: true })).toHaveTextContent(/^I build/)
  })

  it('Projects shows the slide for the current step', () => {
    render(<ProjectsPanel />)
    act(() => setUI({ stop: 2, step: 3 }))
    const s = slides()
    expect(s).toHaveLength(content.projects.length)
    expect(s[3]).toHaveClass('on')
    // Not aria-hidden: the other slides hold focusable controls (Tab into one scrolls to it).
    s.forEach((el, i) => { if (i !== 3) expect(el).not.toHaveClass('on'); expect(el).not.toHaveAttribute('aria-hidden') })
    expect(s[3]).toHaveTextContent(`04 / 0${content.projects.length} · ${content.projects[3].status}`)
  })

  it('Details opens the inspect sheet; Visit site only with a demo link', () => {
    render(<ProjectsPanel />)
    act(() => setUI({ stop: 2, step: 0 }))
    content.projects.forEach((p, n) => {
      const visit = slides()[n].querySelector('a')
      if (p.links.demo) {
        expect(visit).toHaveAttribute('href', p.links.demo)
        expect(visit).toHaveAttribute('target', '_blank')
      } else expect(visit).toBeNull()
    })
    fireEvent.click(document.querySelector('[data-card="0"]')!)
    expect(getUI().inspect).toBe(0)
  })

  it('a bar and the arrows go to that step', () => {
    render(<ProjectsPanel />)
    act(() => setUI({ stop: 2, step: 1 }))
    fireEvent.click(btn(`Project 3: ${content.projects[2].name}`))
    expect(goToStep).toHaveBeenLastCalledWith(2, 2)
    fireEvent.click(btn('Next project'))
    expect(goToStep).toHaveBeenLastCalledWith(2, 2)
    fireEvent.click(btn('Previous project'))
    expect(goToStep).toHaveBeenLastCalledWith(2, 0)
    act(() => setUI({ step: 0 }))
    expect(btn('Previous project')).toBeDisabled()
  })

  it('focusing a later slide scrolls to its step', () => {
    render(<ProjectsPanel />)
    act(() => setUI({ stop: 2, step: 0 }))
    act(() => document.querySelector<HTMLElement>('[data-card="3"]')!.focus())
    expect(goToStep).toHaveBeenCalledWith(2, 3)
  })
})
