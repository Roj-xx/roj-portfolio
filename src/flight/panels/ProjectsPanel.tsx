import { content } from '../../content'
import Panel from './Panel'

export default function ProjectsPanel() {
  return (
    <Panel chapter={1} wide>
      <h2 className="display">Projects</h2>
      <div className="cards">
        {content.projects.map((p, n) => (
          <button key={p.id} type="button" className="card" data-card={n}>
            <h3>{p.name}</h3>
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
