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

export default function HonoursPanel() {
  const { stop, step } = useFlightUI()
  const here = stop === 4
  // While the section fades in or out, hold the end step it is arriving at or leaving from (as Projects does).
  const cur = here ? step : stop < 4 ? 0 : STEPS[3] - 1
  const [k, setK] = useState(1) // count-up progress, 0..1
  const [flipped, setFlipped] = useState<number | null>(null)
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
  return (
    <Panel chapter={3} wide>
      <h2 className="display rv"><Underline>Honours</Underline></h2>
      <div ref={sec} className={cur ? 'hon rv at1' : 'hon rv'}>
        <div className="scr">
          <div className="stats">
            <p className="stat"><b className="display">{n(S.champs)}</b><span className="mono">Championships</span></p>
            <p className="stat"><b className="display">Top {n(12)}</b><span className="mono">PH Startup Week</span></p>
            <p className="stat"><b className="display">{n(S.awards)}</b><span className="mono">Awards</span></p>
            <p className="stat"><b className="display">{n(S.certs)}</b><span className="mono">Trainings &amp; certs</span></p>
          </div>
          <div className="wins">
            {CARDS.map((h, i) => (
              <button key={h.title} type="button" className={`flip${h.card === 'big' ? ' big' : ''}${flipped === i ? ' on' : ''}`}
                onClick={() => setFlipped(flipped === i ? null : i)} onFocus={() => { if (getUI().step !== 0) goToStep(4, 0) }}>
                <span className="in">
                  <span className="face front"><span className="t mono">{h.label}</span><span className="h display">{h.title}</span></span>
                  <span className="face back"><span className="t mono">{h.issuer}</span>{h.note && <span className="p">{h.note}</span>}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="scr">
          <ul className="tl">
            {REST.map((h) => (
              <li key={h.title}><b>{h.title}</b> · {h.issuer}{h.year && <span className="muted mono"> {h.year}</span>}</li>
            ))}
          </ul>
          <h3 className="display">{CERT.title}</h3>
          <ul className="certs">{CERT.note.split('; ').map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      </div>
    </Panel>
  )
}
