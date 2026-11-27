import { useLayoutEffect } from 'react'
import { syncHeroAnimations } from '../heroSync'
import { content } from '../content'

export default function Origin() {
  useLayoutEffect(syncHeroAnimations, [])
  return (
    <>
      <div className="pointer-events-none flex min-h-[100svh] flex-col justify-center pb-16 pt-24">
        <h1 data-hero="h1" className="hero-rise pointer-events-auto w-fit font-display text-7xl leading-none sm:text-8xl lg:text-9xl">
          {content.name}
        </h1>
        <p data-hero="name" className="hero-fade hero-fade-1 pointer-events-auto mt-5 w-fit font-mono text-sm tracking-wide text-[var(--muted)]">
          {content.fullName}
        </p>
        <p data-hero="headline" className="hero-fade hero-fade-2 pointer-events-auto mt-8 max-w-xl font-display text-2xl leading-snug sm:text-3xl">
          {content.headline}
        </p>
      </div>
      <div className="scrim grid max-w-2xl gap-10">
        <p className="text-lg leading-relaxed">{content.about}</p>
        <div>
          <h2 className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">How I build</h2>
          <p className="mt-3 text-lg leading-relaxed">{content.howIBuild}</p>
        </div>
        <div>
          <h2 className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">Skills</h2>
          <dl className="mt-4 grid gap-4">
            {content.skills.map((g) => (
              <div key={g.group} className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-6">
                <dt className="font-mono text-sm text-[var(--muted)]">{g.group}</dt>
                <dd>{g.items.join(' · ')}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </>
  )
}
