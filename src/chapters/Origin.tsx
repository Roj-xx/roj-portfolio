import { motion, useReducedMotion } from 'motion/react'
import { content } from '../content'

const ease = [0.22, 1, 0.36, 1] as const

export default function Origin() {
  const calm = useReducedMotion()
  // Lead: the h1 moves (transform only, never hidden). Support: name + headline fade, overlapping.
  const lead = calm ? {} : { initial: { y: 28 }, animate: { y: 0 }, transition: { duration: 0.8, ease } }
  const support = (delay: number) =>
    calm ? {} : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, ease, delay } }
  return (
    <>
      <div className="flex min-h-[100svh] flex-col justify-center pb-16 pt-24">
        <motion.h1 {...lead} className="font-display text-7xl leading-none sm:text-8xl lg:text-9xl">
          {content.name}
        </motion.h1>
        <motion.p {...support(0.15)} className="mt-5 font-mono text-sm tracking-wide text-[var(--muted)]">
          {content.fullName}
        </motion.p>
        <motion.p {...support(0.3)} className="mt-8 max-w-xl font-display text-2xl leading-snug sm:text-3xl">
          {content.headline}
        </motion.p>
      </div>
      <div className="grid max-w-2xl gap-10 pb-8">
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
