import type { CSSProperties } from 'react'
import { content } from '../../content'
import { openInspect } from '../dock'
import { goToStep } from '../scrollDriver'
import { ArrowIcon } from '../sections/icons'
import { getUI, useFlightUI } from '../store'
import Panel from './Panel'

const P = content.projects, len = P.length
const two = (n: number) => String(n).padStart(2, '0')

export default function ProjectsPanel() {
  const { stop, step } = useFlightUI()
  // ui.step belongs to the current stop: while Projects fades in or out, hold the end slide it is leaving from or arriving at.
  const cur = stop === 2 ? step : stop < 2 ? 0 : len - 1
  return (
    <Panel chapter={1} wide fit>
      <div className="car">
        <div className="track" style={{ translate: `${-cur * 100}% 0` }}>
          {P.map((p, n) => (
            <article key={p.id} className={n === cur ? 'slide on' : 'slide'}
              onFocus={() => { if (getUI().step !== n) goToStep(2, n) }}>
              <div className="shot">
                {p.images[0] ? <img src={p.images[0]} alt={`${p.name} screenshot`} loading="lazy" /> : <div className="ph mono">no site yet</div>}
              </div>
              <div className="txt">
                <p className="kicker mono">{two(n + 1)} / {two(len)} · {p.status}</p>
                <h2>{p.name}</h2>
                <p className="short">{p.short}</p>
                <p className="meta mono">{p.role} · {p.teamSize === 1 ? 'solo' : `team of ${p.teamSize}`} · {p.timeline}</p>
                <ul className="chips">{p.stack.map((s) => <li key={s} className="chip mono">{s}</li>)}</ul>
                <div className="btns">
                  {p.links.demo && <a className="btn primary" href={p.links.demo} target="_blank" rel="noreferrer">Visit site ↗</a>}
                  <button type="button" className={p.links.demo ? 'btn' : 'btn primary'} data-card={n} aria-haspopup="dialog" onClick={() => openInspect(n)}>Details</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="carnav">
        <div className="bars" style={{ '--n': len } as CSSProperties}>
          {P.map((p, n) => (
            <button key={p.id} type="button" aria-label={`Project ${n + 1}: ${p.name}`} aria-current={n === cur || undefined}
              className={n < cur ? 'done' : n === cur ? 'on' : undefined} style={n === cur ? { '--s': n } as CSSProperties : undefined}
              onClick={() => { if (n !== cur) goToStep(2, n) }}><i /></button>
          ))}
        </div>
        {/* aria-disabled, not disabled: a disabled button drops the focus it holds at the end of the row. */}
        <div className="arrows">
          <button type="button" aria-label="Previous project" aria-disabled={cur === 0} onClick={() => { if (cur > 0) goToStep(2, cur - 1) }}><ArrowIcon dir="left" /></button>
          <button type="button" aria-label="Next project" aria-disabled={cur === len - 1} onClick={() => { if (cur < len - 1) goToStep(2, cur + 1) }}><ArrowIcon dir="right" /></button>
        </div>
      </div>
    </Panel>
  )
}
