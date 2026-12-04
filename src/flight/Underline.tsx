import type { ReactNode } from 'react'

/** A word with a hand-drawn stroke that draws itself as the panel's --rv (set by PanelDriver) rises. */
export default function Underline({ children }: { children: ReactNode }) {
  return (
    <span className="underline-wrap">
      {children}
      <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path pathLength="1" d="M1 5 C 14 1, 22 7, 38 4 S 62 2, 76 5 S 92 3, 99 4" />
      </svg>
    </span>
  )
}
