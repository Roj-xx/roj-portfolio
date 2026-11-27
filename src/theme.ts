import { useCallback, useState } from 'react'

export type Theme = 'dark' | 'light'

// Mirrored by the inline script in index.html (tests keep them in sync).
export function resolveInitialTheme(stored: string | null, _prefersDark: boolean): Theme {
  if (stored === 'dark' || stored === 'light') return stored
  return 'dark' // product decision: dark by default, OS preference ignored
}

const current = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')

export function useTheme(): { theme: Theme; toggle(): void } {
  const [theme, setTheme] = useState<Theme>(current)
  const toggle = useCallback(() => {
    const next: Theme = current() === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('theme', next)
    } catch {
      /* private mode: theme still applies for this visit */
    }
    setTheme(next)
  }, [])
  return { theme, toggle }
}
