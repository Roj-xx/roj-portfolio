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
            return (
              <section key={id} className={i === open ? 'pan on' : 'pan'} onMouseEnter={() => { if (!portrait()) setOpen(i) }}>
                <h3>
                  <button type="button" aria-expanded={i === open} aria-controls={`beyond-${id}`} onClick={() => setOpen(i)} onFocus={() => setOpen(i)}>
                    <BeyondIcon id={id} />
                    <span className="name">{heading}</span>
                    <span className="n mono">{items.length} things</span>
                  </button>
                </h3>
                <ul id={`beyond-${id}`} hidden={i !== open}>
                  {items.map((t, k) => (
                    // An item that is a bare URL renders as a pill link labelled with its site.
                    <li key={k}>{t.startsWith('https://') ? <a href={t} target="_blank" rel="noreferrer" className="pill mono">{spotify(t) && <SocialIcon id="spotify" />}{spotify(t) ? 'My Spotify' : new URL(t).hostname} ↗</a> : t}</li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}
