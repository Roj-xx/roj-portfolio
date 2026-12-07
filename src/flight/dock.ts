import { flushSync } from 'react-dom'
import { getUI, setUI } from './store'
import { lockScroll } from './scrollDriver'

// No three.js here: openInspect runs in the entry chunk. The camera stays parked at Projects; the sheet opens over it.
const card = (n: number) => document.querySelector<HTMLElement>(`.flight [data-card="${n}"]`)

export function openInspect(n: number) {
  if (getUI().stop !== 2 || getUI().inspect != null) return
  lockScroll(true)
  setUI({ inspect: n })
}

export function closeInspect() {
  const n = getUI().inspect
  if (n == null) return
  lockScroll(false)
  flushSync(() => setUI({ inspect: null })) // the background leaves inert before focus goes back
  card(n)?.focus({ preventScroll: true })
}
