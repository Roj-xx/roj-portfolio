export type ChapterId = 'origin' | 'projects' | 'experience' | 'honours' | 'contact'

export const CHAPTERS: { id: ChapterId; numeral: 'I' | 'II' | 'III' | 'IV' | 'V'; title: string }[] = [
  { id: 'origin', numeral: 'I', title: 'Origin' },
  { id: 'projects', numeral: 'II', title: 'Projects' },
  { id: 'experience', numeral: 'III', title: 'Experience' },
  { id: 'honours', numeral: 'IV', title: 'Honours' },
  { id: 'contact', numeral: 'V', title: 'Contact' },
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
  return /^[1-5]$/.test(e.key) ? CHAPTERS[Number(e.key) - 1].id : null
}

export const chapterFromHash = (hash: string): ChapterId | null =>
  CHAPTERS.find((c) => c.id === hash.replace(/^#/, ''))?.id ?? null
