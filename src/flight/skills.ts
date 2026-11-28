import type { Project } from '../content.ts'

/** Indices of projects whose stack contains `skill` (case-insensitive). */
export const projectsUsing = (skill: string, projects: Project[]): number[] => {
  const s = skill.toLowerCase()
  return projects.flatMap((p, i) => (p.stack.some((t) => t.toLowerCase() === s) ? [i] : []))
}
