import { CHAPTERS } from '../chapters'
import { content } from '../content'
import { goToChapter } from '../scroll'
import { useCurrentChapter } from '../hooks/useCurrentChapter'
import ThemeToggle from './ThemeToggle'

const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]'

export default function Nav() {
  const current = useCurrentChapter()
  return (
    <nav
      aria-label="Chapters"
      className="fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-3 px-4 py-3 font-mono text-xs sm:px-8"
    >
      <ul className="flex items-center gap-3 sm:gap-6">
        {CHAPTERS.map((c) => (
          <li key={c.id}>
            <a
              href={'#' + c.id}
              aria-label={`${c.numeral} ${c.title}`}
              aria-current={current === c.id ? 'true' : undefined}
              onClick={(e) => {
                e.preventDefault()
                goToChapter(c.id)
              }}
              className={`rounded px-1 py-1 text-[var(--muted)] transition-colors hover:text-[var(--fg)] aria-[current=true]:text-[var(--accent)] aria-[current=true]:underline aria-[current=true]:underline-offset-4 ${focus}`}
            >
              <span>{c.numeral}</span>
              <span className="hidden sm:inline"> {c.title}</span>
            </a>
          </li>
        ))}
        <li aria-hidden className="hidden text-[var(--line)] sm:block">1–4</li>
      </ul>
      <div className="flex items-center gap-3">
        <a href={content.contact.resume} className={`rounded text-[var(--muted)] hover:text-[var(--fg)] ${focus}`}>
          Resume
        </a>
        <ThemeToggle />
      </div>
    </nav>
  )
}
