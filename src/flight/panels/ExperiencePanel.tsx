import { useState } from 'react'
import { content } from '../../content'
import { fx } from '../store'
import Panel from './Panel'
import Underline from '../Underline'

export default function ExperiencePanel() {
  const [role, setRole] = useState(-1)
  return (
    <Panel chapter={2}>
      <h2 className="display rv"><Underline>Experience</Underline></h2>
      <ul className="tl rv">
        {content.experience.map((e, i) => (
          <li key={i}>
            <button type="button" className={role === i ? 'role on' : 'role'} aria-expanded={role === i} onClick={() => { setRole(role === i ? -1 : i); fx.pulse = 0.6 }}>
              <b>{e.role}</b> · {e.org}
              <span className="muted mono"> {e.dates}</span>
            </button>
            {role === i && <p className="detail">{e.summary}</p>}
          </li>
        ))}
      </ul>
    </Panel>
  )
}
