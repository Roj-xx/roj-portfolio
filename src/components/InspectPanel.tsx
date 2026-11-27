import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import type { Project } from '../content'
import { chapterForKey } from '../chapters'
import { setScrollLocked } from '../scroll'

export type InspectMode = 'popover' | 'sheet'

const QUERIES = ['(pointer: coarse)', '(max-width: 767px)']
const wantsSheet = () => QUERIES.some((q) => matchMedia(q).matches)

/** 'sheet' on touch or narrow screens, else 'popover'; follows resize. */
export function useInspectMode(): InspectMode {
  const sheet = useSyncExternalStore(
    (cb) => {
      const mqs = QUERIES.map((q) => matchMedia(q))
      mqs.forEach((m) => m.addEventListener('change', cb))
      return () => mqs.forEach((m) => m.removeEventListener('change', cb))
    },
    wantsSheet,
    () => false,
  )
  return sheet ? 'sheet' : 'popover'
}

const EASE = [0.23, 1, 0.32, 1] as const
const MARGIN = 8

type Pos = { left: number; top: number; origin: string }
const GAP = 20

// Right of the entry (top-aligned) when it fits; else below; else above. Always clamped into the viewport.
function place(anchor: HTMLElement, panel: HTMLElement): Pos {
  const a = anchor.getBoundingClientRect()
  const w = panel.offsetWidth
  const h = panel.offsetHeight
  const vw = document.documentElement.clientWidth
  const vh = innerHeight
  const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi))
  if (a.right + GAP + w <= vw - MARGIN) {
    const top = clamp(a.top, MARGIN, vh - h - MARGIN)
    return { left: a.right + GAP, top, origin: `0px ${clamp(a.top + 24 - top, 0, h)}px` }
  }
  const left = clamp(a.left, MARGIN, vw - w - MARGIN)
  const ox = clamp(a.left + a.width / 2 - left, 0, w)
  if (a.bottom + MARGIN + h <= vh - MARGIN || a.top - MARGIN - h < MARGIN)
    return { left, top: clamp(a.bottom + MARGIN, MARGIN, vh - h - MARGIN), origin: `${ox}px 0` }
  return { left, top: a.top - MARGIN - h, origin: `${ox}px 100%` }
}

const label = 'font-mono text-[0.7rem] uppercase tracking-wider text-[var(--muted)]'
const line = 'border-t border-[var(--line)] py-2.5'
// Short facts: label left, value right.
const pair = `${line} grid grid-cols-[auto_1fr] items-baseline gap-x-4`
const val = 'text-right [overflow-wrap:anywhere]'

function Rows({ project: p }: { project: Project }) {
  const links = [
    ['Repo', p.links.repo],
    ['Demo', p.links.demo],
  ].filter((l): l is [string, string] => !!l[1])
  return (
    <dl className="border-b [&>div:first-child]:border-t-0 border-[var(--line)] text-sm">
      <div className={pair}>
        <dt className={label}>Role</dt>
        <dd className={val}>{p.role}</dd>
      </div>
      <div className={pair}>
        <dt className={label}>Team size</dt>
        <dd className={`${val} font-mono tabular-nums`}>{p.teamSize}</dd>
      </div>
      <div className={line}>
        <dt className={label}>Stack</dt>
        <dd>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {p.stack.map((s, i) => (
              <li key={i} className="rounded border border-[var(--line)] px-1.5 py-0.5 font-mono text-xs [overflow-wrap:anywhere]">
                {s}
              </li>
            ))}
          </ul>
        </dd>
      </div>
      <div className={pair}>
        <dt className={label}>Timeline</dt>
        <dd className={`${val} font-mono tabular-nums`}>{p.timeline}</dd>
      </div>
      <div className={line}>
        <dt className={label}>What I owned</dt>
        <dd className="mt-1 [overflow-wrap:anywhere]">{p.owned}</dd>
      </div>
      <div className={pair}>
        <dt className={label}>Outcome</dt>
        <dd className={val}>{p.outcome}</dd>
      </div>
      {links.length > 0 && (
        <div className={line}>
          <dt className={label}>Links</dt>
          <dd className="mt-1 grid gap-1">
            {links.map(([name, href]) => (
              <a
                key={name}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-[var(--accent)] underline underline-offset-2 [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                {name}: {href.replace(/^https?:\/\//, '')}
              </a>
            ))}
          </dd>
        </div>
      )}
    </dl>
  )
}

export default function InspectPanel({
  project,
  mode,
  open,
  onClose,
  onDismiss,
  anchor,
  pinned = false,
  panelId,
  onHoverChange,
}: {
  project: Project
  mode: InspectMode
  open: boolean
  onClose: () => void
  /** Popover only: close without moving focus back (entry scrolled away, or a chapter key was pressed). */
  onDismiss?: () => void
  anchor?: HTMLElement | null
  /** Popover only: clicked open, so move focus into it for keyboard access to links. */
  pinned?: boolean
  /** DOM id for the panel, so the trigger can aria-control it. */
  panelId?: string
  onHoverChange?: (hovering: boolean) => void
}) {
  const reduce = useReducedMotion()
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState<Pos | null>(null)
  const sheet = mode === 'sheet'
  const d = reduce ? 0 : undefined

  useEffect(() => {
    if (!open) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (!sheet && chapterForKey(e)) onDismiss?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, sheet, onClose, onDismiss])

  useEffect(() => {
    if (!open || !sheet) return
    setScrollLocked(true)
    return () => setScrollLocked(false)
  }, [open, sheet])

  useEffect(() => {
    if (!open) return
    if (sheet) closeRef.current?.focus()
    else if (pinned) ref.current?.focus()
  }, [open, sheet, pinned])

  useLayoutEffect(() => {
    if (!open || sheet || !anchor) return
    const update = () => {
      const a = anchor.getBoundingClientRect()
      if (a.bottom <= 0 || a.top >= innerHeight || a.right <= 0 || a.left >= innerWidth) return onDismiss?.()
      if (ref.current) setPos(place(anchor, ref.current))
    }
    update()
    addEventListener('resize', update)
    addEventListener('scroll', update, { passive: true })
    return () => {
      removeEventListener('resize', update)
      removeEventListener('scroll', update)
    }
  }, [open, sheet, anchor, project, onDismiss])

  const trap = (e: KeyboardEvent) => {
    if (!sheet || e.key !== 'Tab') return
    const f = ref.current!.querySelectorAll<HTMLElement>('button, a[href]')
    const [first, last] = [f[0], f[f.length - 1]]
    if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus())
    else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus())
  }

  const head = (
    <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] pb-2.5">
      <h3 id={titleId} className="font-display text-xl leading-tight [overflow-wrap:anywhere]">
        {project.name}
      </h3>
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="-mr-1 -mt-1 shrink-0 rounded p-1.5 text-[var(--muted)] hover:text-[var(--fg)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>
    </div>
  )

  return createPortal(
    <AnimatePresence>
      {open && sheet && (
        <motion.div
          key="sheet"
          className="fixed inset-0 z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: d ?? 0.2 }}
        >
          <div className="absolute inset-0 bg-black/55" onClick={onClose} />
          <motion.div
            ref={ref}
            id={panelId}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onKeyDown={trap}
            data-lenis-prevent
            className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-xl border border-b-0 border-[var(--line)] bg-[var(--bg)] p-5 pb-8 text-[var(--fg)] shadow-[0_-12px_32px_rgb(0_0_0/0.3)]"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: d ?? 0.3, ease: [0.32, 0.72, 0, 1] }}
          >
            {head}
            <Rows project={project} />
          </motion.div>
        </motion.div>
      )}
      {open && !sheet && (
        <motion.div
          key="popover"
          ref={ref}
          data-inspect-panel
          data-lenis-prevent
          id={panelId}
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
          onPointerEnter={() => onHoverChange?.(true)}
          onPointerLeave={() => onHoverChange?.(false)}
          className="fixed z-50 max-h-[calc(100dvh-1rem)] w-[min(22rem,calc(100vw-1rem))] overflow-y-auto overscroll-contain rounded-lg border border-[var(--line)] bg-[var(--bg)] p-4 text-[var(--fg)] shadow-[0_12px_32px_rgb(0_0_0/0.3)] outline-none"
          style={{
            left: pos?.left ?? 0,
            top: pos?.top ?? 0,
            visibility: pos ? 'visible' : 'hidden',
            transformOrigin: pos?.origin,
          }}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: d ?? 0.16, ease: EASE }}
        >
          {head}
          <Rows project={project} />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
