// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dismissBoot } from '../../src/boot'
import { sigilCrossD, sigilLettersD } from '../../src/flight/sigilData'

const html = readFileSync('index.html', 'utf8')

describe('boot splash markup', () => {
  it('is hidden from AT, uses the sigil paths, respects reduced motion and no-JS', () => {
    expect(html).toContain('id="boot"')
    expect(html).toMatch(/id="boot" aria-hidden="true"/)
    expect(html).toContain(`d="${sigilCrossD()}"`)
    expect(html).toContain(`d="${sigilLettersD()}"`)
    expect(html).toContain('prefers-reduced-motion')
    expect(html).toMatch(/<noscript><style>#boot\{display:none\}<\/style><\/noscript>/)
  })
})

describe('dismissBoot', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = '<div id="boot"></div>'
  })
  afterEach(() => vi.restoreAllMocks())

  it('fades then removes a splash that had become visible', () => {
    vi.spyOn(performance, 'now').mockReturnValue(2000)
    dismissBoot()
    dismissBoot()
    expect(document.getElementById('boot')?.classList.contains('boot-out')).toBe(true)
    vi.advanceTimersByTime(300)
    expect(document.getElementById('boot')).toBeNull()
  })
  it('removes immediately on a fast load', () => {
    vi.spyOn(performance, 'now').mockReturnValue(100)
    dismissBoot()
    expect(document.getElementById('boot')).toBeNull()
  })
  it('is a no-op when missing', () => {
    document.body.innerHTML = ''
    expect(() => dismissBoot()).not.toThrow()
  })
})
