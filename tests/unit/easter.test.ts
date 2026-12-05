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

import { createSequence } from '../../src/easterEggs'

const key = (k: string, o: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean; target: EventTarget | null }> = {}) =>
  ({ key: k, ctrlKey: false, metaKey: false, altKey: false, target: null, ...o })
const type = (feed: ReturnType<typeof createSequence>, keys: string[], t0 = 0, step = 100) => keys.map((k, i) => feed(key(k), t0 + i * step))

test('roj: true on the last letter, case-insensitive, then starts over', () => {
  const f = createSequence('roj')
  expect(type(f, ['r', 'o', 'j'])).toEqual([false, false, true])
  expect(type(f, ['R', 'O', 'J'], 1000)).toEqual([false, false, true])
})

test('roj: a wrong key or a pause resets, a repeated r keeps the start', () => {
  const f = createSequence('roj')
  expect(type(f, ['r', 'x', 'o', 'j'])).toEqual([false, false, false, false])
  expect(type(f, ['r', 'r', 'o', 'j'], 1000).at(-1)).toBe(true)
  expect(f(key('r'), 5000)).toBe(false)
  expect(f(key('o'), 5100)).toBe(false)
  expect(f(key('j'), 7000)).toBe(false) // 1900 ms pause
})

test('roj: typing in fields and modified keys are ignored, Shift is transparent', () => {
  const f = createSequence('roj')
  const input = document.createElement('input')
  const editable = document.createElement('div')
  editable.setAttribute('contenteditable', 'true')
  expect([f(key('r'), 0), f(key('o', { target: input }), 50), f(key('j', { target: editable }), 100)]).toEqual([false, false, false])
  expect([f(key('r'), 200), f(key('o', { ctrlKey: true }), 250), f(key('Shift'), 280), f(key('o'), 300), f(key('j'), 400)]).toEqual([false, false, false, false, true])
})
