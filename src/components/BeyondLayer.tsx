import { useEffect, useRef, useState } from 'react'
import { beyondReturnTarget, closeBeyond, useBeyond } from '../beyond'
import { content } from '../content'
import { setScrollLocked } from '../scroll'
import { lockScroll } from '../flight/scrollDriver'
import { BeyondIcon, SocialIcon } from '../flight/sections/icons'

const CATEGORIES = ['volunteering', 'music', 'games', 'sports', 'stories'] as const

/** The hidden "Beyond the office" layer. Shared by the flight and the flat page; opened with openBeyond(). */
export default function BeyondLayer() {
  return useBeyond().open ? <Dialog /> : null
}

// In the portrait stack, opening a panel moves the others under the pointer, so hover would cascade; tap and focus still open.
const portrait = () => matchMedia('(max-aspect-ratio: 4/5)').matches
const spotify = (url: string) => new URL(url).hostname === 'open.spotify.com'
// Photos dropped into src/assets/beyond/<category>/ are picked up at build time, in file-name order.
const PHOTOS = import.meta.glob('../assets/beyond/*/*.{jpg,jpeg,png,webp,avif}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
// Each panel opens on its chosen photo; the rest follow in file-name order.
const FIRST: Record<string, string> = { volunteering: 'sv5', music: 'mcr', games: 'dota2', sports: 'pickle1', stories: 'got' }
const photosOf = (id: string) => {
  const all = Object.keys(PHOTOS).filter((p) => p.includes(`/beyond/${id}/`)).sort()
  const first = all.findIndex((p) => p.split('/').pop()!.replace(/\.\w+$/, '') === FIRST[id])
  return (first > 0 ? [...all.slice(first), ...all.slice(0, first)] : all).map((p) => PHOTOS[p])
}

/** The open panel's photos cross-fade every 2.5 s (reduced motion: the first one stays). */
function Slides({ urls, on }: { urls: string[]; on: boolean }) {
  const [k, setK] = useState(0)
  useEffect(() => {
    if (!on || urls.length < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setK((i) => (i + 1) % urls.length), 2500)
    return () => clearInterval(id)
  }, [on, urls.length])
  if (!urls.length) return null
  return <div className="slides" aria-hidden="true">{urls.map((u, i) => <img key={u} src={u} alt="" loading="lazy" className={i === k ? 'on' : ''} />)}</div>
}

function Dialog() {
  const box = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(0)
  useEffect(() => {
    // Only one of the two scroll drivers is running; the other call is a no-op.
    lockScroll(true); setScrollLocked(true)
    closeBtn.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); closeBeyond(); return }
      if (e.key !== 'Tab') return
      const f = [...box.current!.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.closest('[hidden]'))
      const a = document.activeElement
      const [first, last] = [f[0], f[f.length - 1]]
      if (!box.current!.contains(a) || (e.shiftKey ? a === first : a === last)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      }
    }
    addEventListener('keydown', key)
    return () => {
      removeEventListener('keydown', key)
      lockScroll(false); setScrollLocked(false)
      beyondReturnTarget()?.focus({ preventScroll: true })
    }
  }, [])
  return (
    <div className="beyond-layer" onMouseDown={(e) => { if (e.target === e.currentTarget) closeBeyond() }}>
      <div ref={box} className="beyond" role="dialog" aria-modal="true" aria-labelledby="beyond-title">
        <header>
          <div>
            <p className="kick mono">Off the clock</p>
            <h2 id="beyond-title">Beyond the office</h2>
          </div>
          <button ref={closeBtn} type="button" className="mono" onClick={closeBeyond}>Close</button>
        </header>
        <div className="acc">
          {CATEGORIES.map((id, i) => {
            const { heading, items } = content.beyond[id]
            // The photos tell it; only links (a bare URL item) stay as text.
            const links = items.filter((t) => t.startsWith('https://'))
            return (
              <section key={id} className={i === open ? 'pan on' : 'pan'} style={{ '--k': i } as React.CSSProperties} onMouseEnter={() => { if (!portrait()) setOpen(i) }}>
                <Slides urls={photosOf(id)} on={i === open} />
                <h3>
                  <button type="button" aria-expanded={i === open} aria-controls={links.length ? `beyond-${id}` : undefined} onClick={() => setOpen(i)} onFocus={() => setOpen(i)}>
                    <BeyondIcon id={id} />
                    <span className="name">{heading}</span>
                  </button>
                </h3>
                {links.length > 0 && (
                  <ul id={`beyond-${id}`} hidden={i !== open}>
                    {links.map((t) => (
                      <li key={t}><a href={t} target="_blank" rel="noreferrer" className="pill mono">{spotify(t) && <SocialIcon id="spotify" />}{spotify(t) ? 'My Spotify' : new URL(t).hostname} ↗</a></li>
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}
