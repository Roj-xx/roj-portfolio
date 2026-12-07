import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ContactLinks from '../../src/components/ContactLinks'
import { content } from '../../src/content'

const c = content.contact
const btn = (label: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!
const live = () => document.querySelector('[aria-live="polite"]')!
const mockClipboard = (writeText: unknown) => Object.defineProperty(navigator, 'clipboard', { value: writeText && { writeText }, configurable: true })

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  mockClipboard(undefined)
})

describe('ContactLinks', () => {
  it('copies the email and announces it', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    mockClipboard(writeText)
    render(<ContactLinks />)
    await act(async () => fireEvent.click(btn('Copy email')))
    expect(writeText).toHaveBeenCalledWith('roj.laguna@gmail.com')
    expect(live()).toHaveTextContent('Email copied')
    expect(btn('Copy email')).toHaveClass('ok')
    act(() => vi.advanceTimersByTime(1500))
    expect(btn('Copy email')).not.toHaveClass('ok')
  })

  it('phone copies +639955436453', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    mockClipboard(writeText)
    render(<ContactLinks />)
    const phone = btn('Copy phone number +63 995 543 6453')
    expect(phone).toHaveAttribute('data-tip', '+63 995 543 6453 · click to copy')
    await act(async () => fireEvent.click(phone))
    expect(writeText).toHaveBeenCalledWith('+639955436453')
    expect(live()).toHaveTextContent('Phone number copied')
    expect(phone).toHaveClass('ok')
  })

  it('falls back to selecting the text when the clipboard is missing', async () => {
    mockClipboard(undefined)
    render(<ContactLinks />)
    await act(async () => fireEvent.click(btn('Copy email')))
    expect(window.getSelection()!.toString()).toBe(c.email)
    expect(live()).toHaveTextContent('Press Ctrl+C to copy')

    // a rejecting clipboard falls back the same way
    window.getSelection()!.removeAllRanges()
    mockClipboard(vi.fn().mockRejectedValue(new Error('denied')))
    await act(async () => fireEvent.click(btn('Copy email')))
    expect(window.getSelection()!.toString()).toBe(c.email)
  })

  it('icons are in order phone, LinkedIn, Facebook, GitHub, Discord with the right hrefs', () => {
    const { container } = render(<ContactLinks />)
    const socs = [...container.querySelectorAll<HTMLElement>('.soc')]
    expect(socs.map((s) => s.getAttribute('aria-label'))).toEqual(['Copy phone number +63 995 543 6453', 'LinkedIn', 'Facebook', 'GitHub', 'Discord'])
    expect(socs[0].tagName).toBe('BUTTON')
    expect(socs.slice(1).map((a) => a.getAttribute('href'))).toEqual([c.linkedin, c.facebook, c.github, c.discord])
    for (const a of socs.slice(1)) {
      expect(a).toHaveAttribute('target', '_blank')
      expect(a).toHaveAttribute('rel', 'noreferrer')
    }
    // every icon draws something
    for (const s of socs) expect(s.querySelector('svg path')).not.toBeNull()
    expect(screen.getByText(c.email)).toHaveClass('addr')
  })
})
