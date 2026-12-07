import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { content } from '../../src/content'
import ExperiencePanel from '../../src/flight/panels/ExperiencePanel'
import OriginPanel from '../../src/flight/panels/OriginPanel'
import ProjectsPanel from '../../src/flight/panels/ProjectsPanel'
import { goToStep } from '../../src/flight/scrollDriver'
import { getUI, resetFlightUI, setUI } from '../../src/flight/store'
import Flight from '../../src/flight/Flight'
import FlatPage from '../../src/FlatPage'

vi.mock('../../src/flight/scene/FlightScene', () => ({ default: () => null }))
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
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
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

  const roleCards = () => [...document.querySelectorAll<HTMLElement>('.xp-r .role')]
  const tab = (name: string) => [...document.querySelectorAll<HTMLButtonElement>('.tab')].find((b) => b.textContent === name)!

  it('step picks the lit role and its year', () => {
    render(<ExperiencePanel />)
    act(() => setUI({ stop: 3, step: 2 }))
    expect(tab('Work (4)')).toHaveAttribute('aria-pressed', 'true')
    expect(tab('Leadership (6)')).toHaveAttribute('aria-pressed', 'false')
    const c = roleCards()
    expect(c).toHaveLength(4)
    c.forEach((el, i) => { expect(el.classList.contains('on')).toBe(i === 2); expect(el).not.toHaveAttribute('aria-hidden') })
    expect(document.querySelector('.year')).toHaveTextContent(/^2022$/)
    const lit = content.experience.filter((e) => e.kind === 'work')[2]
    expect(document.querySelector('.now')).toHaveTextContent(`${lit.role} · ${lit.org}`)
    act(() => roleCards()[1].focus())
    expect(goToStep).toHaveBeenCalledWith(3, 1)
  })

  it('Leadership tab clamps nothing and shows 6 cards; Work clamps step 5 to the last', () => {
    render(<ExperiencePanel />)
    act(() => setUI({ stop: 3, step: 5 }))
    expect(roleCards()[3]).toHaveClass('on')
    fireEvent.click(tab('Leadership (6)'))
    expect(tab('Leadership (6)')).toHaveAttribute('aria-pressed', 'true')
    const c = roleCards()
    expect(c).toHaveLength(6)
    expect(c[5]).toHaveClass('on')
    expect(c.filter((el) => el.classList.contains('on'))).toHaveLength(1)
  })
})

describe('one h1 per page', () => {
  const h1s = () => [...document.querySelectorAll('h1')].map((h) => h.textContent)
  it('flight: a visually hidden "Roj", the hero line is not a heading', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} })) // reduced motion: no Lenis
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    render(<Flight tier="full" onReady={() => {}} onFail={() => {}} />)
    expect(h1s()).toEqual([content.name])
    expect(document.querySelector('h1')).toHaveClass('sr-only')
  })
  it('flat: only the Origin chapter "Roj"', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
    vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} })
    render(<FlatPage />)
    expect(h1s()).toEqual([content.name])
  })
})
