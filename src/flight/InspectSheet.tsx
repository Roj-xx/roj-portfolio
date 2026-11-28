import { useEffect, useRef, type KeyboardEvent } from 'react'
import { content } from '../content'
import { closeInspect } from './dock'
import { useFlightUI } from './store'

/** The full project sheet; it opens over the scene once the camera has docked at the card. No history entry. */
export default function InspectSheet() {
  const { inspect } = useFlightUI()
  const sheet = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (inspect == null) return
    const t = setTimeout(() => closeBtn.current?.focus({ preventScroll: true }), 350) // after the dock
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') closeInspect() }
    addEventListener('keydown', esc)
    return () => { clearTimeout(t); removeEventListener('keydown', esc) }
  }, [inspect])
  if (inspect == null) return null
  const p = content.projects[inspect]
  // aria-modal: keep Tab inside the sheet.
  const trap = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return
    const f = [...sheet.current!.querySelectorAll<HTMLElement>('a[href], button')]
    const [first, last] = [f[0], f[f.length - 1]]
    if (e.shiftKey ? document.activeElement === first : document.activeElement === last) {
      e.preventDefault()
      ;(e.shiftKey ? last : first).focus()
    }
  }
  return (
    <div className="sheet-wrap" onClick={closeInspect}>
      <div ref={sheet} className="sheet" role="dialog" aria-modal="true" aria-label={p.name} onClick={(e) => e.stopPropagation()} onKeyDown={trap} data-lenis-prevent>
        <button ref={closeBtn} type="button" className="x mono" onClick={closeInspect}>Close</button>
        <p className="mono kicker">Item 0{inspect + 1} · {p.outcome}</p>
        <h2>{p.name}</h2>
        <p className="muted">{p.oneLiner}</p>
        <dl className="grid">
          <dt>Role</dt><dd>{p.role}</dd>
          <dt>Team</dt><dd>{p.teamSize} {p.teamSize === 1 ? 'person' : 'people'}</dd>
          <dt>Stack</dt><dd>{p.stack.join(' · ')}</dd>
          <dt>Timeline</dt><dd>{p.timeline}</dd>
          <dt>What I owned</dt><dd>{p.owned}</dd>
          <dt>Outcome</dt><dd>{p.outcome}</dd>
        </dl>
        {p.images.length ? (
          p.images.map((src, i) => <img key={src} className="shot" src={src} alt={`${p.name} screenshot ${i + 1}`} loading="lazy" />)
        ) : (
          <div className="shot placeholder mono" aria-hidden="true">Screenshot</div>
        )}
        {(p.links.demo || p.links.repo) && (
          <div className="btns">
            {p.links.demo && <a className="btn primary" href={p.links.demo} target="_blank" rel="noreferrer">Live demo</a>}
            {p.links.repo && <a className="btn" href={p.links.repo} target="_blank" rel="noreferrer">Repo</a>}
          </div>
        )}
      </div>
    </div>
  )
}
