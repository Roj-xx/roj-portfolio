import { CHAPTERS } from '../chapters'
import { goToStop } from './scrollDriver'
import { navLabelEls, setUI, useFlightUI } from './store'

/** The hero's four chapter links: DOM buttons the 3D hero positions over each nav relic cone. */
export default function NavLabels() {
  const { nav } = useFlightUI()
  return (
    <div className="navlabels">
      {CHAPTERS.map((c, k) => (
        <button key={c.id} type="button" ref={(el) => { navLabelEls[k] = el }} className={'navlabel mono' + (nav === k ? ' on' : '')} style={{ opacity: 0 }} tabIndex={-1} aria-hidden="true"
          onMouseEnter={() => setUI({ nav: k })} onMouseLeave={() => setUI({ nav: -1 })} onFocus={() => setUI({ nav: k })} onBlur={() => setUI({ nav: -1 })}
          onClick={() => goToStop(k + 1)}>
          <span>{c.numeral}</span> {c.title}
        </button>
      ))}
    </div>
  )
}
