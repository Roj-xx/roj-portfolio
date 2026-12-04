// Dismisses the inline #boot splash from index.html. No three import: stays in the entry chunk.
const FADE_MS = 300

export function dismissBoot(): void {
  const el = document.getElementById('boot')
  if (!el || el.classList.contains('boot-out')) return
  // The CSS delay counts from parse, not navigation start, so read the real opacity: never flash a hidden splash in.
  const o = getComputedStyle(el).opacity
  if (+o < 0.05) return el.remove()
  el.style.opacity = o // boot-out has no `from`, so it fades out of this pinned value
  el.classList.add('boot-out')
  setTimeout(() => el.remove(), FADE_MS)
}
