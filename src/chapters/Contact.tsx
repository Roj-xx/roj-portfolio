import { content } from '../content'
import Heading from './Heading'

const link =
  'inline-flex min-h-11 items-center border-b border-[var(--line)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]'

export default function Contact() {
  const c = content.contact
  return (
    <>
      <Heading numeral="IV" title="Contact" />
      <p className="max-w-xl text-lg">Looking for a software development or project management internship.</p>
      <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-2 font-mono text-sm">
        <li><a className={link} href={`mailto:${c.email}`}>{c.email}</a></li>
        <li><a className={link} href={c.github}>GitHub</a></li>
        <li><a className={link} href={c.linkedin}>LinkedIn</a></li>
        <li><a className={link} href={c.resume} download>Download resume</a></li>
      </ul>
    </>
  )
}
