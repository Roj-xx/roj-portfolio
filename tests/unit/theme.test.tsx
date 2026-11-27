import { readFileSync } from 'node:fs'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import ThemeToggle from '../../src/components/ThemeToggle'
import { resolveInitialTheme, useTheme } from '../../src/theme'

describe('resolveInitialTheme', () => {
  it('prefers stored valid value', () => expect(resolveInitialTheme('light', true)).toBe('light'))
  it('falls back to system dark', () => expect(resolveInitialTheme(null, true)).toBe('dark'))
  it('defaults to dark even if system is light', () => expect(resolveInitialTheme(null, false)).toBe('dark'))
  it('ignores garbage', () => expect(resolveInitialTheme('garbage', false)).toBe('dark'))
})

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.dataset.theme = 'dark'
  })
  it('flips data-theme, label and localStorage', () => {
    render(<ThemeToggle />)
    fireEvent.click(screen.getByRole('button', { name: 'Switch to daylight' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem('theme')).toBe('light')
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
  })
})

const css = readFileSync('src/index.css', 'utf8')
const vars = (theme: string) => {
  const block = css.match(new RegExp(String.raw`\[data-theme="${theme}"\]\s*\{([^}]*)\}`))![1]
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]))
}
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe.each(['dark', 'light'])('%s contrast', (theme) => {
  const v = vars(theme)
  it('defines all tokens, no pure black/white bg', () => {
    for (const k of ['bg', 'fg', 'muted', 'accent', 'line']) expect(v[k]).toBeTruthy()
    expect(['#000000', '#ffffff']).not.toContain(v.bg.toLowerCase())
  })
  it('fg/bg >= 4.5', () => expect(ratio(v.fg, v.bg)).toBeGreaterThanOrEqual(4.5))
  it('muted/bg >= 4.5', () => expect(ratio(v.muted, v.bg)).toBeGreaterThanOrEqual(4.5))
  it('accent/bg >= 3', () => expect(ratio(v.accent, v.bg)).toBeGreaterThanOrEqual(3))
})

describe('useTheme store', () => {
  beforeEach(() => {
    cleanup()
    localStorage.clear()
    document.documentElement.dataset.theme = 'dark'
  })
  it('keeps every instance in sync when one toggles', () => {
    const Probe = ({ id }: { id: string }) => <span data-testid={id}>{useTheme().theme}</span>
    render(
      <>
        <ThemeToggle />
        <Probe id="other" />
      </>,
    )
    expect(screen.getByTestId('other').textContent).toBe('dark')
    fireEvent.click(screen.getByRole('button', { name: 'Switch to daylight' }))
    expect(screen.getByTestId('other').textContent).toBe('light')
  })
})
