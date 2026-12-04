import { useTheme } from '../theme'

export default function ThemeToggle() {
  const { theme, toggle } = useTheme()
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to daylight' : 'Switch to dark'}
      className="rounded-full border border-[var(--line)] min-h-11 px-3 sm:px-4 font-mono text-xs text-[var(--muted)] transition-colors hover:text-[var(--fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
    >
      {theme === 'dark' ? 'Daylight' : 'Dark'}
    </button>
  )
}
