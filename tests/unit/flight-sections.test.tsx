import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CERTS, content, honourStats } from '../../src/content'
import ExperiencePanel from '../../src/flight/panels/ExperiencePanel'
import HonoursPanel from '../../src/flight/panels/HonoursPanel'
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
  it('Origin leads with the name and shows the line and six stack tags', () => {
    const { container } = render(<OriginPanel />)
    const tiles = [...container.querySelectorAll('.tech li')]
    expect(tiles.map((t) => t.textContent)).toEqual(['React', 'TypeScript', 'Node.js', 'Flutter', 'Firebase', 'Unity'])
    expect(tiles.every((t) => t.tagName !== 'BUTTON' && t.querySelector('svg'))).toBe(true)
    expect(screen.getByText(content.origin.line)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, hidden: true })).toHaveTextContent('Genroj Louise Laguna')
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
    vi.mocked(goToStep).mockClear()
    // aria-disabled, not disabled (that would drop focus); the guard keeps a click at an end from scrolling.
    expect(btn('Previous project')).toHaveAttribute('aria-disabled', 'true')
    expect(btn('Previous project')).not.toBeDisabled()
    expect(btn('Next project')).toHaveAttribute('aria-disabled', 'false')
    fireEvent.click(btn('Previous project'))
    fireEvent.click(btn(`Project 1: ${content.projects[0].name}`)) // the current bar: no rewind to its step start
    act(() => setUI({ step: content.projects.length - 1 }))
    fireEvent.click(btn('Next project'))
    expect(goToStep).not.toHaveBeenCalled()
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

  const W = content.experience.filter((e) => e.kind === 'work').length
  it('the tab follows the step: every work role, then every leadership role', () => {
    render(<ExperiencePanel />)
    act(() => setUI({ stop: 3, step: W - 1 }))
    expect(tab(`Work (${W})`)).toHaveAttribute('aria-pressed', 'true')
    expect(roleCards()[W - 1]).toHaveClass('on')
    act(() => setUI({ step: W }))
    expect(tab('Leadership (6)')).toHaveAttribute('aria-pressed', 'true')
    expect(roleCards()).toHaveLength(6)
    expect(roleCards()[0]).toHaveClass('on')
    act(() => setUI({ step: W + 5 }))
    expect(roleCards()[5]).toHaveClass('on')
    expect(roleCards().filter((el) => el.classList.contains('on'))).toHaveLength(1)
    fireEvent.click(tab(`Work (${W})`))
    expect(goToStep).toHaveBeenLastCalledWith(3, 0)
  })

  it('clicking the lit role card does not scroll (no rewind); another card does', () => {
    render(<ExperiencePanel />)
    act(() => setUI({ stop: 3, step: W + 1 }))
    fireEvent.click(roleCards()[1])
    expect(goToStep).not.toHaveBeenCalled()
    fireEvent.click(roleCards()[3])
    expect(goToStep).toHaveBeenLastCalledWith(3, W + 3)
  })
})

describe('honours', () => {
  // Reduced motion: the count-up shows the final numbers at once.
  beforeEach(() => { vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} })) })
  const wins = () => [...document.querySelectorAll<HTMLElement>('#honours .win')]

  it('shows the stats from content and eight hover cards on step 0', () => {
    render(<HonoursPanel />)
    act(() => setUI({ stop: 4, step: 0 }))
    const { champs, awards, certs } = honourStats(content.honours)
    const stats = [...document.querySelectorAll('#honours .stat')].map((s) => s.textContent)
    expect(stats).toEqual([`${champs}Championships`, 'Top 12PH Startup Week', `${awards}Awards`, `${certs}Trainings & certs`])
    const f = wins()
    expect(f).toHaveLength(8)
    expect(f.every((b) => b.tabIndex === 0)).toBe(true)
    expect(f.filter((b) => b.classList.contains('big'))).toHaveLength(4)
    const h = content.honours.find((x) => x.card === 'big')!
    expect(f[0]).toHaveTextContent(`${h.label}${h.title}${h.note}`)
    // Every card has a highlight to reveal on hover.
    expect(f.every((c) => c.querySelector('.p')!.textContent!.length > 10)).toBe(true)
    expect(document.querySelector('#honours .hon [aria-hidden]')).toBeNull() // the step-0 cards stay reachable on step 1
    expect(screen.getByRole('heading', { level: 2, hidden: true })).toHaveTextContent('Honours')
  })

  it('with motion the counts start from 0 on arrival, but "Top 12" is a rank and never counts', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
    render(<HonoursPanel />)
    act(() => setUI({ stop: 4, step: 0 }))
    const stats = [...document.querySelectorAll('#honours .stat b')].map((s) => s.textContent)
    expect(stats).toEqual(['0', 'Top 12', '0', '0'])
  })

  it('step 1 shows the remaining honours, step 2 the 14 certificates', () => {
    render(<HonoursPanel />)
    act(() => setUI({ stop: 4, step: 1 }))
    const rest = content.honours.filter((h) => !h.card && h.title !== CERTS).map((h) => h.title)
    expect(rest).toHaveLength(6)
    rest.forEach((t) => expect(screen.getByText(t)).toBeInTheDocument())
    const scr = () => [...document.querySelectorAll('#honours .scr')].map((s) => s.className)
    expect(scr()).toEqual(['scr past', 'scr on', 'scr'])
    act(() => setUI({ step: 2 }))
    expect(scr()).toEqual(['scr past', 'scr past', 'scr on'])
    expect(screen.getAllByRole('heading', { level: 3, hidden: true }).map((h) => h.textContent)).toEqual(['Also recognised', CERTS])
    expect(document.querySelectorAll('#honours .certs li')).toHaveLength(14)
    expect([...document.querySelectorAll('#honours .certs li')].filter((li) => li.textContent!.endsWith('.'))).toEqual([])
    // The step-0 cards stay focusable; focusing one goes back to step 0 (and only then).
    act(() => wins()[2].focus())
    expect(goToStep).toHaveBeenCalledWith(4, 0)
    vi.mocked(goToStep).mockClear()
    act(() => setUI({ step: 0 }))
    act(() => wins()[3].focus())
    expect(goToStep).not.toHaveBeenCalled()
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
