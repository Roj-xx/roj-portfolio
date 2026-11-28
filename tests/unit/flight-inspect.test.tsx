import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { content } from '../../src/content'
import InspectSheet from '../../src/flight/InspectSheet'
import ProjectsPanel from '../../src/flight/panels/ProjectsPanel'
import { onFlightKey } from '../../src/flight/scrollDriver'
import { getUI, resetFlightUI, setUI } from '../../src/flight/store'

function Harness() {
  return <div className="flight"><main><ProjectsPanel /></main><InspectSheet /></div>
}
const key = (k: string) => ({ key: k, ctrlKey: false, metaKey: false, altKey: false, target: document.body }) as unknown as KeyboardEvent
const card = (n: number) => document.querySelector<HTMLElement>(`[data-card="${n}"]`)!

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  resetFlightUI()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.style.overflow = ''
})

describe('flight inspect', () => {
  it('a card opens only at stop 2', () => {
    render(<Harness />)
    fireEvent.click(card(0))
    expect(screen.queryByRole('dialog')).toBeNull()
    act(() => setUI({ stop: 2 }))
    fireEvent.click(card(0))
    expect(screen.getByRole('dialog', { name: content.projects[0].name })).toHaveAttribute('aria-modal', 'true')
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('focus moves to Close after the dock, Esc closes and focus returns to the card', () => {
    render(<Harness />)
    act(() => setUI({ stop: 2 }))
    card(1).focus()
    fireEvent.click(card(1))
    act(() => { vi.advanceTimersByTime(400) })
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(getUI().inspect).toBeNull()
    expect(card(1)).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
  })

  it('the backdrop and Close close it; clicks inside the sheet do not', () => {
    render(<Harness />)
    act(() => setUI({ stop: 2 }))
    fireEvent.click(card(0))
    fireEvent.click(screen.getByRole('dialog'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('dialog').parentElement!)
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(card(0))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('keys 0-4 are ignored while open', () => {
    render(<Harness />)
    act(() => setUI({ stop: 2 }))
    fireEvent.click(card(0))
    for (const k of ['0', '1', '2', '3', '4']) expect(onFlightKey(key(k))).toBeNull()
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('shows a placeholder without images and the images when present', () => {
    const p = content.projects[0], before = p.images
    render(<Harness />)
    act(() => setUI({ stop: 2 }))
    fireEvent.click(card(0))
    expect(screen.getByText('Screenshot')).toBeInTheDocument()
    act(() => setUI({ inspect: null }))
    p.images = ['/a.png']
    try {
      act(() => setUI({ inspect: 0 }))
      expect(screen.getByRole('img')).toHaveAttribute('src', '/a.png')
    } finally { p.images = before }
  })
})
