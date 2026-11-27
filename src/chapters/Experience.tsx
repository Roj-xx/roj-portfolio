import { content } from '../content'
import Heading from './Heading'

export default function Experience() {
  return (
    <>
      <Heading numeral="III" title="Experience" />
      <ol className="max-w-2xl border-l border-[var(--line)]">
        {content.experience.map((e) => (
          <li key={e.role + e.org} className="relative pb-12 pl-8 last:pb-0">
            <span aria-hidden className="absolute -left-[5px] top-2 size-2.5 rounded-full bg-[var(--accent)]" />
            <p className="font-mono text-xs text-[var(--muted)]">{e.dates}</p>
            <h3 className="mt-1 font-display text-2xl">{e.role}</h3>
            <p className="text-[var(--muted)]">{e.org}</p>
            <p className="mt-3 max-w-prose">{e.summary}</p>
          </li>
        ))}
      </ol>
    </>
  )
}
