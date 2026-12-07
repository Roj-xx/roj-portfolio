import { content } from '../../content'
import { fx } from '../store'
import Panel from './Panel'
import Signature from '../Signature'
import ContactLinks from '../../components/ContactLinks'

export default function ContactPanel() {
  const c = content.contact
  return (
    <Panel chapter={4}>
      <h2 className="display rv">Let's build something that ships.</h2>
      <p className="lead rv">{c.blurb}</p>
      <div className="rv"><ContactLinks /></div>
      {/* The Core flashes as the download starts; never delayed or prevented. */}
      {c.resume && <div className="btns rv"><a className="btn primary" href={c.resume} download onClick={() => { fx.flash = 1; fx.pulse = 1 }}>Resume</a></div>}
      <Signature />
    </Panel>
  )
}
