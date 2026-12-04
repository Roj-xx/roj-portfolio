import { useEffect, useRef, useState } from 'react'
import { content } from '../../content'
import { openInspect } from '../dock'
import { goToStop } from '../scrollDriver'
import { projectsUsing } from '../skills'
import { fx, getUI, setUI, useFlightUI } from '../store'
import Panel from './Panel'
import Underline from '../Underline'

const portraitQuery = () => (typeof matchMedia === 'function' ? matchMedia('(max-aspect-ratio: 4/5)') : null) // flight.css portrait layout

export default function OriginPanel() {
  const { skill } = useFlightUI()
  const used = skill ? projectsUsing(skill, content.projects) : []
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  // Portrait collapses the skills to a count (readability: the panel parks at 1:1). Set on mount and rotation only, never against a toggle.
  const [skillsOpen, setSkillsOpen] = useState(() => !portraitQuery()?.matches)
  useEffect(() => {
    const q = portraitQuery(), on = () => setSkillsOpen(!q?.matches)
    q?.addEventListener('change', on)
    return () => q?.removeEventListener('change', on)
  }, [])
  const chips = content.skills.flatMap((g) => g.items)
  /** Fly to Projects, then open the project once the flight has landed (if still there). A newer pick replaces it. */
  const showProject = (n: number) => {
    goToStop(2)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { if (getUI().stop === 2) openInspect(n) }, 2400)
  }
  return (
    <Panel chapter={0}>
      <h1 className="display rv"><Underline>{content.name}</Underline></h1>
      <p className="muted mono rv">{content.fullName}</p>
      <p className="lead rv">{content.headline}</p>
      <p className="rv">{content.about}</p>
      <details className="rv">
        <summary className="mono">How I build</summary>
        <p>{content.howIBuild}</p>
      </details>
      <details className="skills rv" open={skillsOpen} onToggle={(e) => setSkillsOpen(e.currentTarget.open)}>
        <summary className="mono">Skills ({chips.length})</summary>
        <div className="chips" role="group" aria-label="Skills">
          {chips.map((s) => (
            <button key={s} type="button" className={skill === s ? 'chip on' : 'chip'} aria-pressed={skill === s}
              onClick={() => { const on = skill !== s; setUI({ skill: on ? s : null }); if (on) fx.comet = 0 }}>
              {s}
            </button>
          ))}
        </div>
        <div className="used mono" aria-live="polite" key={skill ?? 'none'}>
          {!skill ? 'Pick a skill to see where it was used.'
            : used.length ? <>Forged with {skill}:{used.map((n) => <button key={n} type="button" onClick={() => showProject(n)}>0{n + 1} {content.projects[n].name}</button>)}</>
            : `No listed project uses ${skill} yet.`}
        </div>
      </details>
    </Panel>
  )
}
