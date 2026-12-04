const WINDOW_MS = 2000
const CLICKS = 5

/** Counts clicks on the Core; true on the 5th within 2000 ms of the 1st, then starts over. */
export function createClickCounter() {
  let times: number[] = []
  return function registerClick(now: number): boolean {
    times = times.filter((t) => now - t < WINDOW_MS)
    times.push(now)
    if (times.length < CLICKS) return false
    times = []
    return true
  }
}

export const registerClick = createClickCounter()

let greeted = false
/** One styled line for whoever opens DevTools; once per page load, not per StrictMode mount. */
export function greet() {
  if (greeted) return
  greeted = true
  console.log('%cGlad you looked under the hood! This is your sign to contact me ;)', 'color:#d9772b;font:600 13px system-ui')
}

/** Detects `word` typed on the keyboard: modified keys and typing in fields are ignored, a wrong key or a pause starts over. */
export function createSequence(word: string, gapMs = 1500) {
  let i = 0
  let last = 0
  return function feed(e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; target: EventTarget | null }, now: number): boolean {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Shift') return false
    if ((e.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return false
    if (now - last > gapMs) i = 0
    last = now
    const k = e.key.toLowerCase()
    i = k === word[i] ? i + 1 : k === word[0] ? 1 : 0
    if (i < word.length) return false
    i = 0
    return true
  }
}

export const typedRoj = createSequence('roj')
