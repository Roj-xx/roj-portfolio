import { content } from '../content'
import Heading from './Heading'
import ContactLinks from '../components/ContactLinks'

const link =
  'inline-flex min-h-11 items-center border-b border-[var(--line)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]'

export default function Contact() {
  const c = content.contact
  return (
    <>
      <Heading numeral="V" title="Contact" />
      <p className="max-w-xl text-lg">{c.blurb}</p>
      <div className="mt-6"><ContactLinks /></div>
      {c.resume && <p className="mt-4 font-mono text-sm"><a className={link} href={c.resume} download>Download resume</a></p>}
    </>
  )
}
