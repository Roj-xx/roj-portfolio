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
  console.log('%cGlad you looked under the hood! This is your sign to contact me ;)', 'color:#b3a0f0;font:600 13px system-ui')
}
