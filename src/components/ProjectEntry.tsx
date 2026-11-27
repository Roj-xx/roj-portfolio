import type { Project } from '../content'

export default function ProjectEntry({
  project,
  index,
  onInspect,
}: {
  project: Project
  index: number
  onInspect: (id: string) => void
}) {
  const img = project.images[0]
  return (
    <article className="group relative grid gap-5 sm:grid-cols-[11rem_1fr] sm:gap-7">
      <div className="relative aspect-[16/10] overflow-hidden rounded-md border border-[var(--line)] transition-colors group-hover:border-[var(--accent)]">
        {img ? (
          <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          // No screenshot yet: an honest placeholder, not a fake one.
          <div
            aria-hidden
            className="flex h-full w-full items-end p-3"
            style={{
              background:
                'linear-gradient(135deg, color-mix(in srgb, var(--accent) 18%, transparent), transparent 60%), repeating-linear-gradient(135deg, transparent 0 11px, var(--line) 11px 12px)',
            }}
          >
            <span className="font-mono text-xs text-[var(--muted)]">{String(index + 1).padStart(2, '0')}</span>
          </div>
        )}
      </div>
      <div>
        <h3 className="font-display text-2xl leading-tight">
          <button
            type="button"
            onClick={() => onInspect(project.id)}
            className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
          >
            {project.name}
          </button>
        </h3>
        <p className="mt-2 max-w-prose text-[var(--muted)]">{project.oneLiner}</p>
        <p className="mt-3 font-mono text-xs text-[var(--muted)]">
          {project.role} · team of {project.teamSize} · {project.timeline}
        </p>
      </div>
    </article>
  )
}
