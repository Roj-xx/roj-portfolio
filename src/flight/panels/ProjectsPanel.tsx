import { content } from '../../content'
import { openInspect } from '../dock'
import { projectsUsing } from '../skills'
import { useFlightUI } from '../store'
import Panel from './Panel'

export default function ProjectsPanel() {
  const { skill } = useFlightUI()
  const used = skill ? projectsUsing(skill, content.projects) : null
  return (
    <Panel chapter={1} wide>
      <h2 className="display rv">Projects</h2>
      <div className="cards rv">
        {content.projects.map((p, n) => (
          <button key={p.id} type="button" className="card" data-card={n} data-tilt aria-haspopup="dialog" onClick={() => openInspect(n)}
            style={used && !used.includes(n) ? { opacity: 0.4 } : undefined}>
            <span className="card-title">{p.name}</span>
            <span className="muted">{p.oneLiner}</span>
            <span className="stats mono">
              <span>Role</span><b>{p.role}</b>
              <span>Stack</span><b>{p.stack.join(', ')}</b>
            </span>
          </button>
        ))}
      </div>
    </Panel>
  )
}
