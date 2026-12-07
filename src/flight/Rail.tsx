import { CHAPTERS } from '../chapters'
import ThemeToggle from '../components/ThemeToggle'
import { content } from '../content'
import { goToStop } from './scrollDriver'
import { useFlightUI } from './store'

export default function Rail() {
  const { stop } = useFlightUI()
  return (
    <nav aria-label="Chapters" className="rail mono">
      {CHAPTERS.map((c, k) => (
        <button key={c.id} type="button" aria-label={c.title} aria-current={stop === k + 1 ? 'true' : undefined} onClick={() => goToStop(k + 1)}>
          <span>{c.title}</span>
          <i />
        </button>
      ))}
      {content.contact.resume && <a className="rail-link" href={content.contact.resume} download>Resume</a>}
      <ThemeToggle />
    </nav>
  )
}
