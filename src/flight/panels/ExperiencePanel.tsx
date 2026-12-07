import { useLayoutEffect, useReducer, useRef, useState } from 'react'
import { content } from '../../content'
import { goToStep, STEPS } from '../scrollDriver'
import { getUI, useFlightUI } from '../store'
import Panel from './Panel'

const TABS = [['work', 'Work'], ['lead', 'Leadership']] as const
const list = (k: 'work' | 'lead') => content.experience.filter((e) => e.kind === k)
const W = list('work').length

export default function ExperiencePanel() {
  const { stop, step } = useFlightUI()
  // While the section fades in or out, hold the end step it is arriving at or leaving from (as Projects does).
  const cur = stop === 3 ? step : stop < 3 ? 0 : STEPS[2] - 1
  // One scroll through every work role, then every leadership role: the tab follows the step.
  const tab = cur < W ? 'work' : 'lead', base = tab === 'work' ? 0 : W
  const roles = list(tab)
  const lit = Math.min(cur - base, roles.length - 1), l = roles[lit], year = l.dates.match(/\d{4}/)?.[0]
  const col = useRef<HTMLOListElement>(null)
  const [y, setY] = useState(0)
  const [w, resized] = useReducer((n: number) => n + 1, 0)
  useLayoutEffect(() => {
    addEventListener('resize', resized)
    return () => removeEventListener('resize', resized)
  }, [])
  // Slide the column so the lit card sits at ~35% of the screen (never above the column's own top, e.g. in portrait).
  useLayoutEffect(() => {
    const ol = col.current, card = ol?.children[lit] as HTMLElement | undefined
    if (!ol || !card) return
    // offsetTop, not the box's rect: the box carries the .rv reveal translate while the section fades in.
    const box = ol.parentElement!, top = (box.offsetParent?.getBoundingClientRect().top ?? 0) + box.offsetTop
    setY(Math.max(0, innerHeight * 0.35 - top) - card.offsetTop)
  }, [lit, tab, w])
  return (
    <Panel chapter={2} wide>
      <div className="xp-l rv">
        <h2 className="sr-only">Experience</h2>
        <div className="tabs">
          {TABS.map(([k, name]) => (
            <button key={k} type="button" className={tab === k ? 'tab mono on' : 'tab mono'} aria-pressed={tab === k} onClick={() => { if (k !== tab) goToStep(3, k === 'work' ? 0 : W) }}>
              {name} ({list(k).length})
            </button>
          ))}
        </div>
        {/* Big year: the lit card's dates carry the same year for assistive tech. */}
        <p className="year display" aria-hidden="true"><span key={`${tab}${year}`}>{year}</span></p>
        <p className="now"><span className="display">{l.role}</span> · {l.org}</p>
      </div>
      <div className="xp-r rv">
        <ol ref={col} style={{ translate: `0 ${y}px` }}>
          {roles.map((e, i) => (
            <li key={`${tab}${i}`}>
              <button type="button" className={i === lit ? 'role on' : 'role'} onClick={() => { if (i !== lit) goToStep(3, base + i) }}
                onFocus={() => { if (getUI().step !== base + i) goToStep(3, base + i) }}>
                <span className="d mono">{e.dates}</span>
                <span className="r display">{e.role}</span>
                <span className="o">{e.org}</span>
                <span className="s">{e.summary}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </Panel>
  )
}
