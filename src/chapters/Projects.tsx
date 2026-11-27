import { useCallback, useEffect, useRef, useState } from 'react'
import { content } from '../content'
import InspectPanel, { useInspectMode } from '../components/InspectPanel'
import ProjectEntry from '../components/ProjectEntry'
import Heading from './Heading'

const INTENT_MS = 150
const PANEL_ID = 'inspect-panel'

export default function Projects() {
  const mode = useInspectMode()
  const [sel, setSel] = useState<{ id: string; anchor: HTMLElement } | null>(null)
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  const timer = useRef<number>(0)
  const quiet = useRef(false) // set while we move focus ourselves, so it doesn't re-open the panel
  const popover = mode === 'popover'

  const later = (fn: () => void) => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(fn, INTENT_MS)
  }
  const show = (id: string, anchor: HTMLElement) => {
    clearTimeout(timer.current) // a pending hide from the previous entry's blur must not close this one
    setSel({ id, anchor })
    setOpen(true)
  }
  const hide = useCallback(() => {
    clearTimeout(timer.current)
    setOpen(false)
    setPinned(false)
  }, [])
  const close = useCallback(() => {
    hide()
    quiet.current = true
    sel?.anchor.querySelector('button')?.focus()
    quiet.current = false
  }, [hide, sel])

  // Dismiss a popover when pressing anywhere outside it and its entry.
  useEffect(() => {
    if (!open || !popover) return
    const down = (e: PointerEvent) => {
      const t = e.target as Node
      if (!sel?.anchor.contains(t) && !(t as Element).closest?.('[data-inspect-panel]')) hide()
    }
    document.addEventListener('pointerdown', down)
    return () => document.removeEventListener('pointerdown', down)
  }, [open, popover, sel, hide])

  useEffect(() => () => clearTimeout(timer.current), [])

  const project = content.projects.find((p) => p.id === sel?.id)

  return (
    <>
      <Heading numeral="II" title="Projects" />
      <div className="grid max-w-2xl gap-14">
        {content.projects.map((p, i) => (
          <ProjectEntry
            key={p.id}
            project={p}
            index={i}
            expanded={open && sel?.id === p.id}
            panelId={PANEL_ID}
            onInspect={(id, el) => {
              clearTimeout(timer.current)
              show(id, el)
              setPinned(popover)
            }}
            onPeek={(id, el, via) => {
              if (!popover || pinned || quiet.current) return
              if (via === 'focus') show(id, el)
              else later(() => show(id, el))
            }}
            onUnpeek={() => popover && !pinned && later(hide)}
          />
        ))}
      </div>
      {project && (
        <InspectPanel
          project={project}
          mode={mode}
          open={open}
          onClose={close}
          onDismiss={hide}
          anchor={sel?.anchor}
          pinned={pinned}
          panelId={PANEL_ID}
          onHoverChange={(h) => {
            if (pinned) return
            if (h) clearTimeout(timer.current)
            else later(hide)
          }}
        />
      )}
    </>
  )
}
