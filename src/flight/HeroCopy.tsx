import { useLayoutEffect } from 'react'
import { syncHeroAnimations } from '../heroSync'
import { content } from '../content'
import { HERO_TEXT } from './heroText'

/** The first screen in both modes; index.html carries the same markup as the static first paint. */
export default function HeroCopy() {
  useLayoutEffect(syncHeroAnimations, [])
  return (
    <section id="hero" className="px-6 sm:px-16 lg:px-24">
      <div className="pointer-events-none flex min-h-[100svh] flex-col items-center pt-[9vh] text-center">
        <p data-hero="kicker" className="hero-fade pointer-events-auto w-fit font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
          {HERO_TEXT.kicker}
        </p>
        <h1 data-hero="title" className="hero-rise pointer-events-auto mt-2.5 w-fit font-display text-[clamp(34px,min(6vw,8vh),76px)] leading-none [text-wrap:wrap]!">
          {HERO_TEXT.title}
        </h1>
        <p data-hero="hint" className="hero-fade hero-fade-2 pointer-events-auto mt-3.5 w-fit font-mono text-sm tracking-wide text-[var(--muted)]">
          {HERO_TEXT.hint}
        </p>
      </div>
    </section>
  )
}

/** Stands in for the flight rail until it exists; also what index.html paints. */
export function RailPlaceholder() {
  return (
    <nav aria-label="Chapters" className="fixed right-3 top-0 z-50 flex h-16 items-center font-mono text-xs sm:right-8">
      {content.contact.resume && (
        <a href={content.contact.resume} className="inline-flex min-h-11 items-center rounded px-2 text-[var(--muted)]">
          Resume
        </a>
      )}
    </nav>
  )
}
