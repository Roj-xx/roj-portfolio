import { expect, test } from 'vitest'
import { createClickCounter } from '../../src/easterEggs'

test('5 clicks inside 2000 ms: true on the 5th, then resets', () => {
  const c = createClickCounter()
  expect([0, 400, 800, 1200, 1600].map(c)).toEqual([false, false, false, false, true])
  expect(c(1700)).toBe(false)
})

test('4 clicks, a 2100 ms pause, then 1 more: false', () => {
  const c = createClickCounter()
  ;[0, 100, 200, 300].forEach(c)
  expect(c(2400)).toBe(false)
})

test('boundary: the 5th click at 1999 ms counts, at 2000 ms it does not', () => {
  const a = createClickCounter()
  expect([0, 1, 2, 3, 1999].map(a).at(-1)).toBe(true)
  const b = createClickCounter()
  expect([0, 1, 2, 3, 2000].map(b).at(-1)).toBe(false)
})
