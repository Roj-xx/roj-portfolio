import type { Content } from './content.ts'

/** Dotted paths of every string containing "TBD". */
export function findPlaceholders(value: unknown, path = ''): string[] {
  if (typeof value === 'string') return value.includes('TBD') ? [path] : []
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => findPlaceholders(v, path ? `${path}.${k}` : k))
  }
  return []
}

/** contact.resume (when set) plus every project image path that `exists` rejects. */
export function findMissingFiles(c: Content, exists: (publicPath: string) => boolean): string[] {
  return [c.contact.resume, ...c.projects.flatMap((p) => p.images)].filter((p) => p && !exists(p))
}

/** `origin.tech.N` paths whose name is not in the Tech skills group. */
export function findUnknownOriginTech(c: Content): string[] {
  const tech = c.skills.find((g) => g.group === 'Tech')?.items ?? []
  return c.origin.tech.flatMap((t, i) => (tech.includes(t) ? [] : [`origin.tech.${i}`]))
}

/** `projects.N.stack.M` paths whose value is not listed in any skills[].items (case-insensitive). */
export function findUnknownStack(c: Content): string[] {
  const known = new Set(c.skills.flatMap((g) => g.items.map((s) => s.toLowerCase())))
  return c.projects.flatMap((p, i) => p.stack.flatMap((s, m) => (known.has(s.toLowerCase()) ? [] : [`projects.${i}.stack.${m}`])))
}
