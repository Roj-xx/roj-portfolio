import { useEffect, type ReactNode } from 'react'
import { CHAPTERS, chapterForKey, type ChapterId } from './chapters'
import Nav from './components/Nav'
import { goToChapter, initScroll } from './scroll'
import Origin from './chapters/Origin'
import Projects from './chapters/Projects'
import Experience from './chapters/Experience'
import Honours from './chapters/Honours'
import Contact from './chapters/Contact'
import CoreStage from './core/CoreStage'
import HeroCopy from './flight/HeroCopy'
import { useQualityTier } from './quality'
import BeyondLayer from './components/BeyondLayer'

const bodies: Record<ChapterId, ReactNode> = {
  origin: <Origin />,
  projects: <Projects />,
  experience: <Experience />,
  honours: <Honours />,
  contact: <Contact />,
}

export default function FlatPage() {
  const tier = useQualityTier()
  useEffect(() => {
    const stop = initScroll()
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || document.querySelector('[aria-modal="true"]')) return
      const id = chapterForKey(e)
      if (id) goToChapter(id)
    }
    addEventListener('keydown', onKey)
    return () => {
      removeEventListener('keydown', onKey)
      stop()
    }
  }, [])
  return (
    <>
      <CoreStage />
      <a
        href="#origin"
        className="fixed left-3 top-3 z-[60] -translate-y-[150%] rounded bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus-visible:translate-y-0 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
      >
        Skip to content
      </a>
      <Nav />
      <BeyondLayer />
      <main>
        <HeroCopy />
        {CHAPTERS.map((c) => (
          <section
            key={c.id}
            id={c.id}
            tabIndex={-1}
            className={`scroll-mt-16 px-6 outline-none sm:px-16 lg:px-24 ${c.id === 'origin' ? 'pb-24' : 'py-24'} ${c.id === 'contact' ? 'pb-40' : ''}`}
          >
            {c.id === 'origin' ? bodies[c.id] : <div className="scrim max-w-2xl">{bodies[c.id]}</div>}
          </section>
        ))}
      </main>
      {tier === 'static' && (
        <button
          type="button"
          onClick={() => {
            try { sessionStorage.setItem('flight', '1') } catch { /* storage blocked */ }
            const u = new URL(location.href)
            u.searchParams.delete('mode')
            history.replaceState(null, '', u)
            location.reload()
          }}
          className="fixed bottom-3 left-3 z-50 min-h-11 rounded-full border border-[var(--line)] bg-[var(--bg)] px-4 font-mono text-xs text-[var(--muted)] hover:text-[var(--fg)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        >
          Try the 3D version
        </button>
      )}
    </>
  )
}
