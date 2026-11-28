import { content } from '../../content'
import { setUI, useFlightUI } from '../store'
import Panel from './Panel'

export default function OriginPanel() {
  const { skill } = useFlightUI()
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
      <div className="chips rv">
        {content.skills.flatMap((g) => g.items).map((s) => (
          <button key={s} type="button" className={skill === s ? 'chip on' : 'chip'} aria-pressed={skill === s} onClick={() => setUI({ skill: skill === s ? null : s })}>
            {s}
          </button>
        ))}
      </div>
    </Panel>
  )
}
