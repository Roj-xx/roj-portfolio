import { useEffect } from 'react'
import { CHAPTERS, chapterForKey } from './chapters'
import Nav from './components/Nav'
import { goToChapter, initScroll } from './scroll'

export default function App() {
  useEffect(() => {
    const stop = initScroll()
    const onKey = (e: KeyboardEvent) => {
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
      <Nav />
      <main>
        {CHAPTERS.map((c) => (
          <section
            key={c.id}
            id={c.id}
            className={`flex flex-col justify-center px-6 sm:px-16 ${c.id === 'projects' ? 'min-h-[200vh]' : 'min-h-screen'}`}
          >
            <p className="font-mono text-sm text-[var(--muted)]">{c.numeral}</p>
            {c.id === "origin" ? <h1 className="font-display text-5xl">Roj</h1> : <h2 className="font-display text-5xl">{c.title}</h2>}
          </section>
        ))}
      </main>
    </>
  )
}
