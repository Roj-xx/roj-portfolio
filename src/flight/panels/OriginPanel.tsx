import { useEffect, useState } from 'react'
import { content } from '../../content'
import { reducedMotion } from '../reveal'
import { TechIcon } from '../sections/icons'
import { useFlightUI } from '../store'
import Panel from './Panel'

const { words, line, tech } = content.origin
const said = `${words.slice(0, -1).map((w) => w.replace(/\.$/, '')).join(', ')} and ${words[words.length - 1]}`

export default function OriginPanel() {
  const { stop } = useFlightUI()
  const [w, setW] = useState(0)
  useEffect(() => {
    if (stop !== 1 || reducedMotion()) return
    const id = setInterval(() => setW((i) => (i + 1) % words.length), 2000)
    return () => clearInterval(id)
  }, [stop])
  const word = reducedMotion() ? words[0] : words[w]
  return (
    <Panel chapter={0} fit>
      {/* The name leads; "Roj" is lit inside "Genroj". */}
      <h2 className="display origin-name rv">Gen<span className="hl">roj</span> Louise Laguna</h2>
      <p className="origin-line rv">{line}</p>
      <p className="origin-h rv">
        I build <span className="swap" aria-live="off" aria-hidden="true"><span key={word}>{word}</span></span>
        <span className="sr-only">{said}</span>
      </p>
      <ul className="tech rv" aria-label="Main stack">
        {tech.map((t) => <li key={t}><TechIcon name={t} /><span className="mono">{t.replace(' Firestore', '')}</span></li>)}
      </ul>
    </Panel>
  )
}
