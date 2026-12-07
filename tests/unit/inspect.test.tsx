import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import InspectPanel from '../../src/components/InspectPanel'
import ProjectEntry from '../../src/components/ProjectEntry'
import type { Project } from '../../src/content'

// jsdom has no layout; an all-zero rect would count as scrolled out of view.
const onScreen = Object.assign(document.createElement('div'), { getBoundingClientRect: () => new DOMRect(100, 100, 200, 50) })

const project: Project = {
  id: 'p',
  name: 'Quest Tracker',
  oneLiner: 'x',
  role: 'Lead programmer',
  teamSize: 4,
  stack: ['React', 'TypeScript'],
  timeline: '3 months',
  owned: 'Game logic',
  outcome: 'Shipped',
  links: { repo: 'https://example.com/repo', demo: 'https://example.com/demo' },
  images: [],
  status: 'Live',
  short: 'x',
}

afterEach(cleanup)
beforeAll(() => {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never
})

const show = (mode: 'popover' | 'sheet', onClose = () => {}, p = project) =>
  render(<InspectPanel project={p} mode={mode} open onClose={onClose} anchor={onScreen} />)

describe('InspectPanel', () => {
  it('Esc calls onClose', () => {
    const onClose = vi.fn()
    show('popover', onClose)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('renders all seven row labels', () => {
    show('popover')
    for (const l of ['Role', 'Team size', 'Stack', 'Timeline', 'What I owned', 'Outcome', 'Links'])
      expect(screen.getByText(l)).toBeInTheDocument()
  })

  it('omits the Links row and missing links', () => {
    show('popover', () => {}, { ...project, links: { repo: 'https://example.com/repo' } })
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })

  it('links open in a new tab safely', () => {
    show('popover')
    for (const a of screen.getAllByRole('link')) {
      expect(a).toHaveAttribute('target', '_blank')
      expect(a).toHaveAttribute('rel', 'noopener noreferrer')
    }
  })

  it('sheet is a labelled modal dialog and traps Tab', () => {
    show('sheet')
    const d = screen.getByRole('dialog', { name: 'Quest Tracker' })
    expect(d).toHaveAttribute('aria-modal', 'true')
    const els = d.querySelectorAll<HTMLElement>('button, a[href]')
    const last = els[els.length - 1]
    last.focus()
    fireEvent.keyDown(d, { key: 'Tab' })
    expect(els[0]).toHaveFocus()
    fireEvent.keyDown(d, { key: 'Tab', shiftKey: true })
    expect(last).toHaveFocus()
  })

  it('popover has no focus trap and is not modal', () => {
    show('popover')
    const d = screen.getByRole('dialog')
    expect(d).not.toHaveAttribute('aria-modal', 'true')
    const els = d.querySelectorAll<HTMLElement>('a[href]')
    els[els.length - 1].focus()
    const ev = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    d.dispatchEvent(ev)
    expect(ev.defaultPrevented).toBe(false)
  })
  it('popover is a labelled non-modal dialog with a close button and the id the trigger controls', () => {
    const onClose = vi.fn()
    render(<InspectPanel project={project} mode="popover" open onClose={onClose} anchor={onScreen} panelId="inspect-panel" />)
    const d = screen.getByRole('dialog', { name: 'Quest Tracker' })
    expect(d).toHaveAttribute('id', 'inspect-panel')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('trigger exposes haspopup, expanded and controls', () => {
    const { rerender } = render(<ProjectEntry project={project} index={0} onInspect={() => {}} panelId="inspect-panel" />)
    const b = screen.getByRole('button', { name: 'Quest Tracker' })
    expect(b).toHaveAttribute('aria-haspopup', 'dialog')
    expect(b).toHaveAttribute('aria-expanded', 'false')
    expect(b).not.toHaveAttribute('aria-controls')
    rerender(<ProjectEntry project={project} index={0} onInspect={() => {}} expanded panelId="inspect-panel" />)
    expect(b).toHaveAttribute('aria-expanded', 'true')
    expect(b).toHaveAttribute('aria-controls', 'inspect-panel')
  })
})
