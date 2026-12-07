import { content } from '../../content'
import Panel from './Panel'
import Underline from '../Underline'

export default function OriginPanel() {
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
      <ul className="skills mono rv">
        {content.skills.map((g) => <li key={g.group}><span className="muted">{g.group}</span> {g.items.join(' · ')}</li>)}
      </ul>
    </Panel>
  )
}
