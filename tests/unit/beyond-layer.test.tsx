import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { closeBeyond, openBeyond, resetBeyond } from '../../src/beyond'
import BeyondLayer from '../../src/components/BeyondLayer'

beforeEach(() => { resetBeyond(); sessionStorage.clear() })
afterEach(() => { cleanup(); document.body.style.overflow = '' })

function Page() {
  return (
    <>
      <button type="button" onClick={openBeyond}>opener</button>
      <section id="contact" tabIndex={-1}>contact</section>
      <BeyondLayer />
    </>
  )
}

describe('BeyondLayer', () => {
  it('opens as a labelled modal dialog with the five categories, locks scroll, focuses Close', () => {
    render(<Page />)
    expect(screen.queryByRole('dialog')).toBeNull()
    screen.getByText('opener').focus()
    fireEvent.click(screen.getByText('opener'))
    const d = screen.getByRole('dialog', { name: 'Beyond the office' })
    expect(d).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByText('Off the clock')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.querySelector('.name')!.textContent)).toEqual(['Volunteering', 'Music', 'Games', 'Sports', 'Stories'])
    expect(document.body.style.overflow).toBe('hidden')
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
  })

  it('Escape closes, unlocks scroll and returns focus to the opener', () => {
    render(<Page />)
    const opener = screen.getByText('opener')
    opener.focus()
    fireEvent.click(opener)
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
  })

  it('Close button and backdrop close it too', () => {
    const { container } = render(<Page />)
    act(() => openBeyond())
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    act(() => openBeyond())
    fireEvent.mouseDown(container.querySelector('.beyond-layer')!)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('Tab wraps inside the dialog, both ways', () => {
    render(<Page />)
    act(() => openBeyond())
    const close = screen.getByRole('button', { name: 'Close' })
    const last = screen.getByRole('button', { name: /Stories/ }) // the last panel button; Stories has no link
    last.focus()
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(close).toHaveFocus()
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(last).toHaveFocus()
  })

  it('Volunteering starts open; focusing Music opens it', () => {
    render(<Page />)
    act(() => openBeyond())
    const vol = screen.getByRole('button', { name: /Volunteering/ })
    const music = screen.getByRole('button', { name: /Music/ })
    expect(vol).toHaveAttribute('aria-expanded', 'true')
    expect(music).toHaveAttribute('aria-expanded', 'false')
    fireEvent.focus(music)
    expect(music).toHaveAttribute('aria-expanded', 'true')
    expect(vol).toHaveAttribute('aria-expanded', 'false')
  })

  it('the Spotify item is a My Spotify link', () => {
    render(<Page />)
    act(() => openBeyond())
    expect(screen.queryByRole('link')).toBeNull() // Music's list is hidden while Volunteering is open
    fireEvent.click(screen.getByRole('button', { name: /Music/ }))
    const a = screen.getByRole('link', { name: 'My Spotify ↗' })
    expect(a).toHaveAttribute('href', 'https://open.spotify.com/user/31nnrymbxijy726lbnvr7zfyht2a')
    expect(a).toHaveClass('pill')
  })

  it('with no focusable opener (Core click, typed roj) focus is not thrown to the end of the page', () => {
    render(<Page />)
    act(() => openBeyond())
    act(() => closeBeyond())
    expect(document.body).toHaveFocus()
  })
})
