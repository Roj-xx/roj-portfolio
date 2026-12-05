import { useTheme } from '../theme'

export default function ThemeToggle() {
  const { theme, toggle } = useTheme()
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to daylight' : 'Switch to dark'}
      className="rounded-full border border-[var(--line)] min-h-11 min-w-11 px-0 sm:px-4 font-mono text-xs text-[var(--muted)] transition-colors hover:text-[var(--fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
    >
      <span aria-hidden className="sm:hidden">{theme === 'dark' ? '☀' : '☾'}</span>
      <span className="sr-only sm:not-sr-only">{theme === 'dark' ? 'Daylight' : 'Dark'}</span>
    </button>
  )
}
