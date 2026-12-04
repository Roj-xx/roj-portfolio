import { LETTER_HALF, sigilCrossD, sigilLetterD } from './sigilData'

const KEYS = ['R', 'O', 'J', 'X'] as const

/** Closing mark: the cross draws first, then R, O, J, X, scrubbed by the panel's --rv (1 under reduced motion). */
export default function Signature() {
  return (
    <div className="signature rv">
      <svg viewBox="-2.2 -2.2 4.4 4.4" aria-hidden="true" focusable="false">
        <path className="sig-cross" pathLength={1} d={sigilCrossD()} style={{ ['--d' as string]: 0, ['--s' as string]: 0.4 }} />
        {KEYS.map((k, i) => (
          <path key={k} className="sig-letter" pathLength={1} d={sigilLetterD(k)} strokeWidth={LETTER_HALF * 2}
            style={{ ['--d' as string]: 0.4 + i * 0.15, ['--s' as string]: 0.15 }} />
        ))}
      </svg>
      <span className="display">Roj</span>
    </div>
  )
}
