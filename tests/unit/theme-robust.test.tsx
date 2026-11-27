import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ThemeToggle from '../../src/components/ThemeToggle'
import { resolveInitialTheme } from '../../src/theme'

const script = readFileSync(resolve(import.meta.dirname, '../../index.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>/)![1]
const runScript = () => {
  delete document.documentElement.dataset.theme
  new Function(script)()
  return document.documentElement.dataset.theme
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('inline no-flash script', () => {
  beforeEach(() => localStorage.clear())
  it.each([
    [null], ['light'], ['dark'], ['garbage'],
  ])('matches resolveInitialTheme(%s)', (stored) => {
    if (stored) localStorage.setItem('theme', stored)
    expect(runScript()).toBe(resolveInitialTheme(stored))
  })
  it('survives getItem throwing', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(runScript()).toBe('dark')
  })
})

describe('ThemeToggle robustness', () => {
  it('still toggles when setItem throws', () => {
    document.documentElement.dataset.theme = 'dark'
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })
    render(<ThemeToggle />)
    fireEvent.click(screen.getByRole('button', { name: 'Switch to daylight' }))
    expect(document.documentElement.dataset.theme).toBe('light')
  })
  it('picks up a pre-set data-theme="light"', () => {
    document.documentElement.dataset.theme = 'light'
    render(<ThemeToggle />)
    expect(screen.getByRole('button', { name: 'Switch to dark' })).toHaveTextContent('Dark')
  })
})
