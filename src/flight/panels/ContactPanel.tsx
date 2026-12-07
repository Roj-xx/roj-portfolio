import { content } from '../../content'
import { fx } from '../store'
import Panel from './Panel'
import Underline from '../Underline'
import Signature from '../Signature'

export default function ContactPanel() {
  const c = content.contact
  return (
    <Panel chapter={4}>
      <h2 className="display rv"><Underline>Contact</Underline></h2>
      <p className="lead rv">{c.blurb}</p>
      <div className="btns rv">
        {/* The Core flashes as the download starts; never delayed or prevented. */}
        {c.resume && <a className="btn primary" href={c.resume} download onClick={() => { fx.flash = 1; fx.pulse = 1 }}>Resume</a>}
        <a className="btn" href={`mailto:${c.email}`}>Email</a>
        <a className="btn" href={c.github} target="_blank" rel="noreferrer">GitHub</a>
        <a className="btn" href={c.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
      </div>
      <Signature />
    </Panel>
  )
}
