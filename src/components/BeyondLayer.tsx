import { useEffect, useRef } from 'react'
import { beyondReturnTarget, closeBeyond, useBeyond } from '../beyond'
import { content } from '../content'
import { setScrollLocked } from '../scroll'
import { lockScroll } from '../flight/scrollDriver'

const CATEGORIES = ['volunteering', 'music', 'games', 'sports', 'stories'] as const

/** The hidden "Beyond the office" layer. Shared by the flight and the flat page; opened with openBeyond(). */
export default function BeyondLayer() {
  return useBeyond().open ? <Dialog /> : null
}

function Dialog() {
  const box = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    // Only one of the two scroll drivers is running; the other call is a no-op.
    lockScroll(true); setScrollLocked(true)
    closeBtn.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); closeBeyond(); return }
      if (e.key !== 'Tab') return
      const f = [...box.current!.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')]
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
          <h2 id="beyond-title">Beyond the office</h2>
          <button ref={closeBtn} type="button" className="mono" onClick={closeBeyond}>Close</button>
        </header>
        <div className="beyond-grid" tabIndex={0} role="group" aria-label="Beyond the office, by category">
          {CATEGORIES.map((id, i) => (
            <section key={id} className="beyond-card" style={{ '--i': i } as React.CSSProperties}>
              <h3>{content.beyond[id].heading}</h3>
              <ul>
                {content.beyond[id].items.map((t, k) => (
                  // An item that is a bare URL renders as a link labelled with its site.
                  <li key={k}>{t.startsWith('https://') ? <a href={t} target="_blank" rel="noreferrer" className="underline underline-offset-2">{new URL(t).hostname.replace(/^(www|open)\./, '')} ↗</a> : t}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
