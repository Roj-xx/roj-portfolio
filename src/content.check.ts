import type { Content } from './content.ts'

/** Dotted paths of every string containing "TBD". */
export function findPlaceholders(value: unknown, path = ''): string[] {
  if (typeof value === 'string') return value.includes('TBD') ? [path] : []
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => findPlaceholders(v, path ? `${path}.${k}` : k))
  }
  return []
}

/** contact.resume plus every project image path that `exists` rejects. */
export function findMissingFiles(c: Content, exists: (publicPath: string) => boolean): string[] {
  return [c.contact.resume, ...c.projects.flatMap((p) => p.images)].filter((p) => !exists(p))
}
