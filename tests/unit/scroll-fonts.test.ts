import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { initScroll } from '../../src/scroll'

// Reduced motion: no Lenis, so a jump is el.scrollIntoView. document.fonts.ready resolves when the test says.
let loaded: () => void
const jump = vi.fn()
beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: new Promise<void>((r) => { loaded = r }) } })
  document.body.innerHTML = '<section id="projects"></section>'
  document.getElementById('projects')!.scrollIntoView = jump
  history.replaceState(null, '', '/#projects')
})
afterEach(() => { vi.unstubAllGlobals(); jump.mockClear(); history.replaceState(null, '', '/') })

const fontsIn = async () => { loaded(); await Promise.resolve(); await Promise.resolve() }

test('fonts arriving re-land on the deep link', async () => {
  const stop = initScroll()
  expect(jump).toHaveBeenCalledTimes(1)
  await fontsIn()
  expect(jump).toHaveBeenCalledTimes(2)
  stop()
})

test('no re-land once the reader has scrolled', async () => {
  const stop = initScroll()
  vi.stubGlobal('scrollY', 400)
  await fontsIn()
  expect(jump).toHaveBeenCalledTimes(1)
  stop()
})

test('no re-land after cleanup', async () => {
  initScroll()()
  await fontsIn()
  expect(jump).toHaveBeenCalledTimes(1)
})
