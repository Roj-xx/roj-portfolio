export type ChapterId = 'origin' | 'projects' | 'experience' | 'contact'

export const CHAPTERS: { id: ChapterId; numeral: 'I' | 'II' | 'III' | 'IV'; title: string }[] = [
  { id: 'origin', numeral: 'I', title: 'Origin' },
  { id: 'projects', numeral: 'II', title: 'Projects' },
  { id: 'experience', numeral: 'III', title: 'Experience' },
  { id: 'contact', numeral: 'IV', title: 'Contact' },
]

export function chapterForKey(e: {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  target: EventTarget | null
}): ChapterId | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null
  const t = e.target as HTMLElement | null
  if (t?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return null
  return /^[1-4]$/.test(e.key) ? CHAPTERS[Number(e.key) - 1].id : null
}

export const chapterFromHash = (hash: string): ChapterId | null =>
  CHAPTERS.find((c) => c.id === hash.replace(/^#/, ''))?.id ?? null
