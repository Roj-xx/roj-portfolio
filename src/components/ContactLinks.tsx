import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { content } from '../content'
import { SocialIcon } from '../flight/sections/icons'

const PHONE_TIP = '+63 995 543 6453'
const HINT = 'Press Ctrl+C to copy'
type Kind = 'email' | 'phone'

/** Email box with copy, then phone (copy) and four profile links. Shared by the flight and the flat page. */
export default function ContactLinks() {
  const c = content.contact
  const [ok, setOk] = useState<Kind | ''>('')
  const [msg, setMsg] = useState('')
  const [fail, setFail] = useState<Kind | ''>('')
  const addr = useRef<HTMLSpanElement>(null)
  const num = useRef<HTMLSpanElement>(null)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy(kind: Kind) {
    clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(kind === 'email' ? c.email : c.phone) // a missing clipboard throws here too
      setFail('')
      setOk(kind)
      setMsg(kind === 'email' ? 'Email copied' : 'Phone number copied')
      timer.current = window.setTimeout(() => { setOk(''); setMsg('') }, 1500)
    } catch {
      // No clipboard: select the text so the visitor can copy it by hand. flushSync so the phone number is in the DOM to select.
      flushSync(() => { setOk(''); setFail(kind); setMsg(HINT) })
      const el = kind === 'email' ? addr.current : num.current
      if (el) window.getSelection()?.selectAllChildren(el)
    }
  }

  const link = (label: string, href: string, id: 'linkedin' | 'facebook' | 'github' | 'discord') => (
    <a className="soc" href={href} target="_blank" rel="noreferrer" aria-label={label} data-tip={label}><SocialIcon id={id} /></a>
  )

  return (
    <div className="contact-links">
      <div className="field">
        <span className="addr" ref={addr}>{c.email}</span>
        <button type="button" className={ok === 'email' ? 'ok' : undefined} aria-label="Copy email" title="Copy email" onClick={() => copy('email')}>
          <SocialIcon id={ok === 'email' ? 'check' : 'copy'} />
        </button>
      </div>
      <div className="socials">
        <button type="button" className={ok === 'phone' ? 'soc ok' : 'soc'} aria-label={`Copy phone number ${PHONE_TIP}`}
          data-tip={ok === 'phone' ? 'Phone number copied' : `${PHONE_TIP} · click to copy`} onClick={() => copy('phone')}>
          <SocialIcon id={ok === 'phone' ? 'check' : 'phone'} />
        </button>
        {link('LinkedIn', c.linkedin, 'linkedin')}
        {link('Facebook', c.facebook, 'facebook')}
        {link('GitHub', c.github, 'github')}
        {link('Discord', c.discord, 'discord')}
      </div>
      <p className={fail ? 'copy-status' : 'copy-status sr-only'} aria-live="polite">{fail === 'phone' && <><span ref={num}>{c.phone}</span> · </>}{msg}</p>
    </div>
  )
}
