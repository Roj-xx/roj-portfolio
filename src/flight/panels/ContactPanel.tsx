import { content } from '../../content'
import Panel from './Panel'

export default function ContactPanel() {
  const c = content.contact
  return (
    <Panel chapter={3}>
      <h2 className="display rv">Contact</h2>
      <p className="lead rv">{c.blurb}</p>
      <div className="btns rv">
        <a className="btn primary" href={c.resume} download>Resume</a>
        <a className="btn" href={`mailto:${c.email}`}>Email</a>
        <a className="btn" href={c.github} target="_blank" rel="noreferrer">GitHub</a>
        <a className="btn" href={c.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
      </div>
    </Panel>
  )
}
