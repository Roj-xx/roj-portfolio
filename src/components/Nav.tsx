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
      className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between gap-2 bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] px-3 font-mono text-xs backdrop-blur-md sm:px-8"
    >
      <ul className="flex items-center gap-1 sm:gap-4">
        {CHAPTERS.map((c) => (
          <li key={c.id}>
            <a
              href={'#' + c.id}
              aria-label={`${c.numeral} ${c.title}`}
              aria-current={current === c.id ? 'true' : undefined}
              onClick={(e) => {
                // Let the browser handle new-tab / modified / non-primary clicks.
                if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
                e.preventDefault()
                goToChapter(c.id)
              }}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded px-2.5 text-[var(--muted)] transition-colors hover:text-[var(--fg)] aria-[current=true]:text-[var(--accent)] aria-[current=true]:underline aria-[current=true]:underline-offset-4 ${focus}`}
            >
              <span>{c.numeral}</span>
              <span className="hidden sm:inline">{c.title}</span>
            </a>
          </li>
        ))}
        <li aria-hidden className="hidden text-[var(--line)] sm:block">1–4</li>
      </ul>
      <div className="flex items-center gap-1 sm:gap-3">
        <a href={content.contact.resume} className={`inline-flex min-h-11 items-center rounded px-2 text-[var(--muted)] hover:text-[var(--fg)] ${focus}`}>
          Resume
        </a>
        <ThemeToggle />
      </div>
    </nav>
  )
}
