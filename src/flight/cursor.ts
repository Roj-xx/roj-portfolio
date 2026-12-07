/** Reticle cursor (replaces the system cursor). Fine pointers only. Returns cleanup. */
export function initCursor(): () => void {
  const root = document.getElementById('cursor')
  const tip = root?.querySelector<HTMLElement>('.cursor-tip')
  const frame = root?.querySelector<HTMLElement>('.cursor-frame')
  if (!root || !tip || !frame || !matchMedia('(pointer: fine)').matches) return () => {}
  const lag = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.22
  document.documentElement.classList.add('cursor-on')
  let mx = -100, my = -100, rx = mx, ry = my, raf = 0

  const move = (e: PointerEvent) => {
    mx = e.clientX; my = e.clientY
    tip.style.transform = `translate(${mx}px, ${my}px)` // the tip is the hotspot: it never lags
    root.classList.add('shown')
    const el = e.target as HTMLElement
    // The scene's hover handlers set the body cursor style over the sigil, nav markers and debris.
    root.classList.toggle('hover', !!el.closest?.('a, button') || document.body.style.cursor === 'pointer')
  }
  const down = () => root.classList.add('press')
  const up = () => root.classList.remove('press')
  const out = (e: PointerEvent) => { if (!e.relatedTarget) root.classList.remove('shown') } // left the window
  const follow = () => {
    rx += (mx - rx) * lag; ry += (my - ry) * lag
    frame.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px)`
    raf = requestAnimationFrame(follow)
  }
  addEventListener('pointermove', move)
  addEventListener('pointerdown', down)
  addEventListener('pointerup', up)
  document.addEventListener('pointerout', out)
  follow()
  return () => {
    removeEventListener('pointermove', move)
    removeEventListener('pointerdown', down)
    removeEventListener('pointerup', up)
    document.removeEventListener('pointerout', out)
    cancelAnimationFrame(raf)
    document.documentElement.classList.remove('cursor-on')
  }
}
