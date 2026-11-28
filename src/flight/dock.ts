import { flushSync } from 'react-dom'
import { getUI, panelEls, setUI } from './store'
import { lockScroll } from './scrollDriver'

// No three.js here: openInspect runs in the entry chunk. Rig turns the offsets into a camera position.
export const UNITS_PER_PX = 0.0115 // 560px panel ≈ 6.4 world units
/** Per chapter, from PanelDriver's last frame: screen scale and fit-to-viewport factor. */
export const scales: number[] = []
export const fits: number[] = []
/** Inspect dock: when on, the camera blends to just in front of the card at (ox, oy) world units from the Projects panel centre. */
export const dock = { on: false, ox: 0, oy: 0 }

const card = (n: number) => document.querySelector<HTMLElement>(`.flight [data-card="${n}"]`)

export function openInspect(n: number) {
  if (getUI().stop !== 2 || getUI().inspect != null) return
  const c = card(n), panel = panelEls[1]
  if (c && panel && scales[1]) {
    const cr = c.getBoundingClientRect(), pr = panel.getBoundingClientRect()
    const k = (UNITS_PER_PX * fits[1]) / scales[1] // screen px at the panel → world units
    dock.ox = (cr.left + cr.width / 2 - (pr.left + pr.width / 2)) * k
    dock.oy = -(cr.top + cr.height / 2 - (pr.top + pr.height / 2)) * k
    dock.on = true
  }
  lockScroll(true)
  setUI({ inspect: n })
}

export function closeInspect() {
  const n = getUI().inspect
  if (n == null) return
  dock.on = false
  lockScroll(false)
  flushSync(() => setUI({ inspect: null })) // the background leaves inert before focus goes back
  card(n)?.focus({ preventScroll: true }) // the card, not the opener: a used-in link sits in a panel that is inert by now
}
