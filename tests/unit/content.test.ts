import { describe, expect, it } from 'vitest'
import { content } from '../../src/content'
import { findMissingFiles, findPlaceholders } from '../../src/content.check'

describe('findPlaceholders', () => {
  it('returns dotted paths of strings containing TBD', () => {
    expect(findPlaceholders({ a: 'x', b: { c: 'TBD name' }, d: ['ok', 'TBD'] })).toEqual(['b.c', 'd.1'])
  })
  it('returns [] when nothing is a placeholder', () => {
    expect(findPlaceholders({ a: 'fine' })).toEqual([])
  })
})

describe('findMissingFiles', () => {
  it('reports the resume when missing', () => {
    expect(findMissingFiles(content, (p) => p !== '/resume.pdf')).toEqual(['/resume.pdf'])
  })
  it('reports nothing when everything exists', () => {
    expect(findMissingFiles(content, () => true)).toEqual([])
  })
  it('reports missing project images', () => {
    const c = { ...content, projects: [{ ...content.projects[0], images: ['/img/a.png'] }] }
    expect(findMissingFiles(c, (p) => p === '/resume.pdf')).toEqual(['/img/a.png'])
  })
})

describe('content', () => {
  it('has 4 to 6 projects', () => {
    expect(content.projects.length).toBeGreaterThanOrEqual(4)
    expect(content.projects.length).toBeLessThanOrEqual(6)
  })
  it('gives every project a role, stack and team size', () => {
    for (const p of content.projects) {
      expect(p.role).not.toBe('')
      expect(p.stack.length).toBeGreaterThan(0)
      expect(p.teamSize).toBeGreaterThanOrEqual(1)
    }
  })
})
