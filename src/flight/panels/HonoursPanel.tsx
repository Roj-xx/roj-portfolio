import { useLayoutEffect, useRef, useState } from 'react'
import { CERTS, content, honourStats } from '../../content'
import { reducedMotion } from '../reveal'
import { goToStep, STEPS } from '../scrollDriver'
import { getUI, useFlightUI } from '../store'
import Panel from './Panel'
import Underline from '../Underline'

const H = content.honours
const S = honourStats(H)
const CARDS = [...H.filter((h) => h.card === 'big'), ...H.filter((h) => h.card === 'small')]
const REST = H.filter((h) => !h.card && h.title !== CERTS)
const CERT = H.find((h) => h.title === CERTS)!

/** Three screens, one per step: the wins, the rest of the honours, the certifications. */
export default function HonoursPanel() {
  const { stop, step } = useFlightUI()
  const here = stop === 4
  // While the section fades in or out, hold the end step it is arriving at or leaving from (as Projects does).
  const cur = here ? step : stop < 4 ? 0 : STEPS[3] - 1
  const [k, setK] = useState(1) // count-up progress, 0..1
  const sec = useRef<HTMLDivElement>(null)
  // Count up over 900 ms, ease-out, each time the section arrives.
  useLayoutEffect(() => {
    if (!here || reducedMotion()) { setK(1); return }
    let id = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 900)
      setK(1 - (1 - p) ** 3)
      if (p < 1) id = requestAnimationFrame(tick)
    }
    setK(0)
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [here])
  // A portrait band scrolls itself. Going down, a screen starts from its top; coming back up, from its foot, so it reads on the
  // way. A focused card (Tab) keeps the top. shortcut: key 4 from Contact also lands at the foot; fix if it bothers anyone.
  const prev = useRef(0)
  useLayoutEffect(() => {
    const el = sec.current?.closest('.sec'), pos = stop * 10 + cur
    if (el) el.scrollTop = pos < prev.current && !el.contains(document.activeElement) ? el.scrollHeight : 0
    prev.current = pos
  }, [stop, cur])
  const n = (v: number) => Math.round(v * k)
  const scr = (i: number) => (i === cur ? 'scr on' : i < cur ? 'scr past' : 'scr')
  const back = (i: number) => () => { if (getUI().step !== i) goToStep(4, i) }
  return (
    <Panel chapter={3} wide fit>
      <h2 className="display rv"><Underline>Honours</Underline></h2>
      <div ref={sec} className="hon rv">
        <div className={scr(0)}>
          <div className="stats">
            <p className="stat"><b className="display">{n(S.champs)}</b><span className="mono">Championships</span></p>
            <p className="stat"><b className="display">Top 12</b><span className="mono">PH Startup Week</span></p>
            <p className="stat"><b className="display">{n(S.awards)}</b><span className="mono">Awards</span></p>
            <p className="stat"><b className="display">{n(S.certs)}</b><span className="mono">Trainings &amp; certs</span></p>
          </div>
          <div className="wins">
            {/* Hover or focus fades in the card's highlight; no flip. */}
            {CARDS.map((h) => (
              <div key={h.title} className={`win${h.card === 'big' ? ' big' : ''}`} tabIndex={0} onFocus={back(0)}>
                <span className="t mono">{h.label}</span>
                <span className="h display">{h.title}</span>
                <span className="p">{h.note || h.issuer}</span>
              </div>
            ))}
          </div>
        </div>
        <div className={scr(1)}>
          <h3 className="display">Also recognised</h3>
          <ul className="more">
            {REST.map((h) => (
              <li key={h.title} tabIndex={0} onFocus={back(1)}>
                <b>{h.title}</b>
                <span className="mono">{h.issuer}{h.year && ` · ${h.year}`}</span>
                {h.note && <span className="p">{h.note}</span>}
              </li>
            ))}
          </ul>
        </div>
        <div className={scr(2)}>
          <h3 className="display">{CERT.title}</h3>
          <ul className="certs">{CERT.note.split('; ').map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      </div>
    </Panel>
  )
}
