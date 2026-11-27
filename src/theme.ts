import { useCallback, useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'

// Mirrored by the inline script in index.html (tests keep them in sync).
export function resolveInitialTheme(stored: string | null, _prefersDark: boolean): Theme {
  if (stored === 'dark' || stored === 'light') return stored
  return 'dark' // product decision: dark by default, OS preference ignored
}

const current = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')

// Every useTheme() shares one store, so the nav toggle also re-themes The Core.
const listeners = new Set<() => void>()
function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useTheme(): { theme: Theme; toggle(): void } {
  const theme = useSyncExternalStore(subscribe, current, () => 'dark' as const)
  const toggle = useCallback(() => {
    const next: Theme = current() === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', next === 'light' ? '#e9eff6' : '#15121f')
    try {
      localStorage.setItem('theme', next)
    } catch {
      /* private mode: theme still applies for this visit */
    }
    listeners.forEach((l) => l())
  }, [])
  return { theme, toggle }
}
