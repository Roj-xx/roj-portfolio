import { useEffect, useRef } from 'react'
import { content } from '../../content'
import { openInspect } from '../dock'
import { goToStop } from '../scrollDriver'
import { projectsUsing } from '../skills'
import { fx, getUI, setUI, useFlightUI } from '../store'
import Panel from './Panel'

export default function OriginPanel() {
  const { skill } = useFlightUI()
  const used = skill ? projectsUsing(skill, content.projects) : []
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  /** Fly to Projects, then open the project once the flight has landed (if still there). A newer pick replaces it. */
  const showProject = (n: number) => {
    goToStop(2)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { if (getUI().stop === 2) openInspect(n) }, 2400)
  }
  return (
    <Panel chapter={0}>
      <h1 className="display rv">{content.name}</h1>
      <p className="muted mono rv">{content.fullName}</p>
      <p className="lead rv">{content.headline}</p>
      <p className="rv">{content.about}</p>
      <details className="rv">
        <summary className="mono">How I build</summary>
        <p>{content.howIBuild}</p>
      </details>
      <div className="chips rv" role="group" aria-label="Skills">
        {content.skills.flatMap((g) => g.items).map((s) => (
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
    </Panel>
  )
}
