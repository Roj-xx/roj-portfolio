import { content } from '../../content'
import Panel from './Panel'
import Underline from '../Underline'

export default function HonoursPanel() {
  return (
    <Panel chapter={3}>
      <h2 className="display rv"><Underline>Honours</Underline></h2>
      <ul className="tl rv">
        {content.honours.map((h, i) => (
          <li key={i}>
            <b>{h.title}</b> · {h.issuer}
            <span className="muted mono"> {h.year}</span>
            <p className="detail">{h.note}</p>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
