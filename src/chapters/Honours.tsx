import { content } from '../content'
import Heading from './Heading'

export default function Honours() {
  return (
    <>
      <Heading numeral="IV" title="Honours" />
      <ul className="max-w-2xl border-l border-[var(--line)]">
        {content.honours.map((h, i) => (
          <li key={i} className="relative pb-12 pl-8 last:pb-0">
            <span aria-hidden className="absolute -left-[5px] top-2 size-2.5 rounded-full bg-[var(--accent)]" />
            <p className="font-mono text-xs text-[var(--muted)]">{h.year}</p>
            <h3 className="mt-1 font-display text-2xl">{h.title}</h3>
            <p className="text-[var(--muted)]">{h.issuer}</p>
            <p className="mt-3 max-w-prose">{h.note}</p>
          </li>
        ))}
      </ul>
    </>
  )
}
