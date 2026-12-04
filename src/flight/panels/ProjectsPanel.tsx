import { content } from '../../content'
import { openInspect } from '../dock'
import { projectsUsing } from '../skills'
import { useFlightUI } from '../store'
import Panel from './Panel'
import Underline from '../Underline'

export default function ProjectsPanel() {
  const { skill } = useFlightUI()
  const used = skill ? projectsUsing(skill, content.projects) : null
  return (
    <Panel chapter={1} wide>
      <h2 className="display rv"><Underline>Projects</Underline></h2>
      <div className="cards rv">
        {content.projects.map((p, n) => (
          <button key={p.id} type="button" className={used && !used.includes(n) ? 'card dim' : 'card'} data-card={n} data-tilt aria-haspopup="dialog" onClick={() => openInspect(n)}>
            <span className="card-title">{p.name}</span>
            <span className="muted">{p.oneLiner}</span>
            {/* Stack and the rest live in the inspect sheet: the card stays short enough to read at laptop height. */}
            <span className="card-role mono">{p.role}</span>
          </button>
        ))}
      </div>
    </Panel>
  )
}
