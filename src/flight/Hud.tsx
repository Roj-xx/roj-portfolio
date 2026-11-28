import { useEffect, useState } from 'react'
import { content } from '../content'
import { useFlightUI } from './store'

export default function Hud() {
  const { stop, found, whole, toast } = useFlightUI()
  const [typed, setTyped] = useState('')
  const full = content.story[stop].log
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setTyped(full); return }
    let n = 0
    setTyped('')
    const id = setInterval(() => {
      n++
      setTyped(full.slice(0, n))
      if (n >= full.length) clearInterval(id)
    }, 28)
    return () => clearInterval(id)
  }, [full])
  return (
    <aside aria-label="Flight status">
      {/* Screen readers get each stop's line once, whole; the typing is visual only (data-contrast: still contrast-checked). */}
      <div className="hud mono" id="log" aria-hidden="true" data-contrast>
        <b>LOG 0{stop}</b> · {typed}
        <span style={{ opacity: typed.length < full.length ? 1 : 0 }}>▍</span>
      </div>
      <p className="sr-only" aria-live="polite">{full}</p>
      <div className="hud mono" id="relics">
        <span className="sr-only">{found.filter(Boolean).length} of 4 relics found</span>
        {found.map((f, k) => <i key={k} className={f ? 'got' : ''} aria-hidden="true" />)}
        {whole ? ' The Core is whole' : ''}
      </div>
      {toast && <div className="toast" role="status" key={toast}>{toast}</div>}
    </aside>
  )
}
