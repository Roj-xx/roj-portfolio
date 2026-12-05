import { useSyncExternalStore } from 'react'

const KEY = 'beyond-used'
const read = () => { try { return sessionStorage.getItem(KEY) === '1' } catch { return false } }

/** `used`: the layer was opened this visit, so the Contact hint retires. No three import (entry chunk). */
let state = { open: false, used: read() }
let opener: HTMLElement | null = null
const subs = new Set<() => void>()
const set = (p: Partial<typeof state>) => { state = { ...state, ...p }; subs.forEach((f) => f()) }

export const getBeyond = () => state
export const useBeyond = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, getBeyond)

/** Open the "Beyond the office" layer; focus returns to whatever held it (see `beyondReturnTarget`). */
export function openBeyond() {
  if (state.open) return
  const a = document.activeElement
  opener = a instanceof HTMLElement && a !== document.body ? a : null
  try { sessionStorage.setItem(KEY, '1') } catch { /* storage blocked */ }
  set({ open: true, used: true })
}
export const closeBeyond = () => { if (state.open) set({ open: false }) }

/** The element focused before opening, if it is still on the page; else nothing (typed `roj` from the page body: focus stays at the top, not a jump to the end). */
export const beyondReturnTarget = () => (opener?.isConnected ? opener : null)

/** Tests only. */
export const resetBeyond = () => { opener = null; state = { open: false, used: false }; subs.forEach((f) => f()) }
