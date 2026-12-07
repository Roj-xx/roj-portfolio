import type { ReactNode } from 'react'
import { CHAPTERS } from '../../chapters'
import { content } from '../../content'
import { panelEls, useFlightUI } from '../store'

/** A full-page chapter section over the world. The scroll driver fades and shows it (--v); until then it stays hidden. */
export default function Panel({ chapter, wide, children }: { chapter: number; wide?: boolean; children: ReactNode }) {
  const { stop } = useFlightUI()
  const c = CHAPTERS[chapter]
  const active = stop === chapter + 1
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
      <div className="sec">
        <p id={`${c.id}-kicker`} className="kicker mono rv">{c.numeral} · {content.story[chapter + 1].name} · {c.title}</p>
        {children}
      </div>
    </section>
  )
}
