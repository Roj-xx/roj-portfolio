import type { ReactNode } from 'react'
import type { Content } from '../../content'

// Drawings from the design mockups (contact-v4, beyond-v1). Colour comes from currentColor; decorative only.
const Line = ({ children, w = 1.6 }: { children: ReactNode; w?: number }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>
)
const Solid = ({ children, box = 24 }: { children: ReactNode; box?: number }) => (
  <svg viewBox={`0 0 ${box} ${box}`} fill="currentColor" aria-hidden="true" focusable="false">{children}</svg>
)

const TECH: Record<string, ReactNode> = {
  React: <><ellipse cx="12" cy="12" rx="10" ry="4" /><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)" /></>,
  TypeScript: <><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M8 11h6M11 11v7M16.5 17.5c.5.4 1.1.5 1.6.3" /></>,
  'Node.js': <path d="M12 2l9 5v10l-9 5-9-5V7z" />,
  Flutter: <path d="M14 3L5 12l3 3L20 3zM14 12l-5 5 5 5h6l-5-5 5-5z" />,
  'Firebase Firestore': <path d="M6 20L9 4l4 6 5-4-2 14z" />,
  Unity: <path d="M12 2l9 5v10l-9 5-9-5V7zM12 12l9-5M12 12v10M12 12L3 7" />,
}
export function TechIcon({ name }: { name: string }) {
  return TECH[name] ? <Line>{TECH[name]}</Line> : null
}

export function SocialIcon({ id }: { id: 'phone' | 'linkedin' | 'facebook' | 'github' | 'discord' | 'spotify' | 'copy' | 'check' }) {
  switch (id) {
    case 'phone': return <Line w={1.8}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></Line>
    case 'copy': return <Line w={1.8}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></Line>
    case 'check': return <Line w={1.8}><path d="M5 12l5 5 9-10" /></Line>
    case 'linkedin': return <Solid><path d="M4.98 3.5a2.5 2.5 0 11-.01 5 2.5 2.5 0 01.01-5zM3 9.75h4V21H3zM9.5 9.75h3.8v1.6h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5c0-1.2-.02-2.73-1.66-2.73-1.67 0-1.92 1.3-1.92 2.64V21h-4z" /></Solid>
    case 'facebook': return <Solid><path d="M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H6v4h3v9h4v-9h3l1-4h-4V9c0-.6.4-1 1-1z" /></Solid>
    case 'github': return <Solid box={16}><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" /></Solid>
    case 'spotify': return <Solid><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.4a.6.6 0 0 1-.9.2c-2.4-1.5-5.4-1.8-9-1a.6.6 0 1 1-.3-1.2c3.9-.9 7.2-.5 9.9 1.1.3.2.4.6.3.9zm1.2-2.7a.8.8 0 0 1-1.1.3c-2.8-1.7-7-2.2-10.2-1.2a.8.8 0 1 1-.5-1.5c3.7-1.1 8.4-.6 11.5 1.4.4.2.5.7.3 1zm.1-2.8C14.6 9 9.2 8.8 6.1 9.8a1 1 0 1 1-.6-1.8c3.6-1.1 9.5-.9 13.3 1.4a1 1 0 0 1-.9 1.5z" /></Solid>
    case 'discord': return <Solid><path fillRule="evenodd" d="M19.5 5.5A16 16 0 0 0 15.6 4.3l-.5 1a14.6 14.6 0 0 0-6.2 0l-.5-1A16 16 0 0 0 4.5 5.5C2 9.2 1.4 12.8 1.7 16.4a16 16 0 0 0 4.8 2.4l1-1.6c-.6-.2-1.1-.5-1.6-.8l.4-.3a11.5 11.5 0 0 0 11.4 0l.4.3c-.5.3-1 .6-1.6.8l1 1.6a16 16 0 0 0 4.8-2.4c.4-4.2-.7-7.8-2.8-10.9zM8.7 14.2c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z" /></Solid>
  }
}

const BEYOND: Record<keyof Content['beyond'], ReactNode> = {
  volunteering: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  music: <><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>,
  games: <><rect x="2" y="7" width="20" height="11" rx="5" /><path d="M7 11v3M5.5 12.5h3" /><circle cx="16" cy="11.5" r=".6" /><circle cx="18" cy="13.5" r=".6" /></>,
  sports: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
  stories: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 9h18M7 5l2 4M12 5l2 4M17 5l2 4" /></>,
}
export function BeyondIcon({ id }: { id: keyof Content['beyond'] }) {
  return <Line>{BEYOND[id]}</Line>
}

export function ArrowIcon({ dir }: { dir: 'left' | 'right' }) {
  return <Line w={1.8}><path d={dir === 'left' ? 'M19 12H5M11 6l-6 6 6 6' : 'M5 12h14M13 6l6 6-6 6'} /></Line>
}
