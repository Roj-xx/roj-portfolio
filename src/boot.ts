// Dismisses the inline #boot splash from index.html. No three import: stays in the entry chunk.
const FADE_MS = 300
const DELAY_MS = 400 // matches the CSS animation-delay: before this the splash was never visible

export function dismissBoot(): void {
  const el = document.getElementById('boot')
  if (!el || el.classList.contains('boot-out')) return
  if (performance.now() < DELAY_MS) return el.remove()
  el.classList.add('boot-out')
  setTimeout(() => el.remove(), FADE_MS)
}
