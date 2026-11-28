/** Lagging cursor ring (grows over anything clickable) and the project cards' tilt + glare. Fine pointers only. Returns cleanup. */
export function initCursor(): () => void {
  const ring = document.getElementById('cursor')
  if (!ring || !matchMedia('(pointer: fine)').matches) return () => {}
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, raf = 0
  const move = (e: PointerEvent) => {
    mx = e.clientX; my = e.clientY
    const el = e.target as HTMLElement
    // The scene's hover handlers set the body cursor over debris, the Core and crystals.
    ring.classList.toggle('big', !!el.closest?.('a, button, summary, [data-tilt]') || document.body.style.cursor === 'pointer')
    const card = el.closest?.('[data-tilt]') as HTMLElement | null
    document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((c) => { if (c !== card) { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg') } })
    if (card) { // at most ±6° / ±5°
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
      card.style.setProperty('--ry', `${(x - 0.5) * 12}deg`); card.style.setProperty('--rx', `${(0.5 - y) * 10}deg`)
      card.style.setProperty('--gx', `${x * 100}%`); card.style.setProperty('--gy', `${y * 100}%`)
    }
  }
  const follow = () => {
    rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18
    ring.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px)`
    raf = requestAnimationFrame(follow)
  }
  addEventListener('pointermove', move)
  follow()
  return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf) }
}
