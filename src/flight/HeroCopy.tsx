import { useLayoutEffect } from 'react'
import { syncHeroAnimations } from '../heroSync'
import { content } from '../content'
import { HERO_TEXT } from './heroText'

/** The first screen in both modes; index.html carries the same markup as the static first paint. */
export default function HeroCopy() {
  useLayoutEffect(syncHeroAnimations, [])
  return (
    <section id="hero" className="px-6 sm:px-16 lg:px-24">
      <div className="pointer-events-none flex min-h-[100svh] flex-col justify-center pb-16 pt-24">
        <p data-hero="kicker" className="hero-fade pointer-events-auto w-fit font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
          {HERO_TEXT.kicker}
        </p>
        <p data-hero="title" className="hero-rise pointer-events-auto mt-5 w-fit font-display text-6xl leading-none sm:text-8xl lg:text-9xl">
          {HERO_TEXT.title}
        </p>
        <p data-hero="hint" className="hero-fade hero-fade-2 pointer-events-auto mt-8 w-fit font-mono text-sm tracking-wide text-[var(--muted)]">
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
      <a href={content.contact.resume} className="inline-flex min-h-11 items-center rounded px-2 text-[var(--muted)]">
        Resume
      </a>
    </nav>
  )
}
