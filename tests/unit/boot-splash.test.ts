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

  const opacity = (o: string) => vi.spyOn(window, 'getComputedStyle').mockReturnValue({ opacity: o } as CSSStyleDeclaration)

  it('pins the current opacity, fades, then removes a splash that had become visible', () => {
    opacity('0.6')
    dismissBoot()
    dismissBoot()
    const el = document.getElementById('boot')!
    expect(el.classList.contains('boot-out')).toBe(true)
    expect(el.style.opacity).toBe('0.6')
    vi.advanceTimersByTime(300)
    expect(document.getElementById('boot')).toBeNull()
  })
  it('removes immediately while the splash is still (nearly) invisible', () => {
    opacity('0.02')
    dismissBoot()
    expect(document.getElementById('boot')).toBeNull()
  })
  it('index.html fail-safe removes a stuck splash after 10s', () => {
    new Function(/<script>(setTimeout\(function\(\)\{var b=.*?)<\/script>/.exec(html)![1])()
    vi.advanceTimersByTime(10000)
    expect(document.getElementById('boot')).toBeNull()
  })
  it('is a no-op when missing', () => {
    document.body.innerHTML = ''
    expect(() => dismissBoot()).not.toThrow()
  })
})
