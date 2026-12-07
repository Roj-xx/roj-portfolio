import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { CHAPTERS } from '../../chapters'
import { content } from '../../content'
import { panelEls, useFlightUI } from '../store'

/** Scales a section's blocks down (zoom) when they are taller than the screen, so a short or wide window never clips or scrolls them. Portrait bands scroll by design. */
function useFit(sec: React.RefObject<HTMLDivElement | null>, on: boolean, deps: unknown[]) {
  useLayoutEffect(() => {
    const el = sec.current
    if (!el || !on) return
    const fit = () => {
      const kids = [...el.children] as HTMLElement[]
      kids.forEach((k) => { k.style.zoom = '' })
      if (window.matchMedia?.('(max-aspect-ratio: 4/5)').matches) return
      const cs = getComputedStyle(el)
      let need = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)
      for (const k of kids) { const m = getComputedStyle(k); need += k.offsetHeight + parseFloat(m.marginTop) + parseFloat(m.marginBottom) }
      const f = el.clientHeight / need
      if (f < 1) { const z = String(Math.max(0.55, Math.floor(f * 97) / 100)); kids.forEach((k) => { k.style.zoom = z }) }
    }
    fit()
    addEventListener('resize', fit)
    document.fonts?.ready.then(fit)
    return () => removeEventListener('resize', fit)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, ...deps])
}

/** A full-page chapter section over the world. The scroll driver fades and shows it (--v); until then it stays hidden. `fit`: stacked blocks that may outgrow a short screen. */
export default function Panel({ chapter, wide, fit, children }: { chapter: number; wide?: boolean; fit?: boolean; children: ReactNode }) {
  const { stop, step } = useFlightUI()
  const c = CHAPTERS[chapter]
  const active = stop === chapter + 1
  const sec = useRef<HTMLDivElement>(null)
  useFit(sec, !!fit, [active, step])
  return (
    <section
      ref={(el) => { panelEls[chapter] = el }}
      id={c.id}
      aria-labelledby={`${c.id}-kicker`}
      className={wide ? 'panel wide' : 'panel'}
      style={{ visibility: 'hidden' }}
      tabIndex={-1}
      inert={!active}
      aria-hidden={!active}
    >
      <div ref={sec} className="sec">
        <p id={`${c.id}-kicker`} className="kicker mono rv">{c.numeral} · {content.story[chapter + 1].name} · {c.title}</p>
        {children}
      </div>
    </section>
  )
}
