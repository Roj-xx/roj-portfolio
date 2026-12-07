import { describe, expect, it } from 'vitest'
import { content, honourStats } from '../../src/content'
import { findMissingFiles, findPlaceholders, findUnknownOriginTech, findUnknownStack } from '../../src/content.check'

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
    expect(findMissingFiles({ ...content, contact: { ...content.contact, resume: '/resume.pdf' } }, (p) => p !== '/resume.pdf')).toEqual(['/resume.pdf'])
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

describe('findUnknownStack', () => {
  const withStack = (stack: string[]) => ({
    ...content,
    skills: [{ group: 'g', items: ['React'] }],
    projects: [{ ...content.projects[0], stack }],
  })
  it('flags stack entries missing from skills', () => {
    expect(findUnknownStack(withStack(['Reactt']))).toEqual(['projects.0.stack.0'])
  })
  it('accepts case-insensitive matches', () => {
    expect(findUnknownStack(withStack(['react']))).toEqual([])
  })
})

describe('story', () => {
  it('has 6 entries matching spec 3.5 names', () => {
    expect(content.story.map((s) => s.name)).toEqual(['The Core', 'The Spark', 'The Forge', 'The Guild', 'The Hall', 'The Signal'])
  })
  it('has four relics', () => {
    expect(content.relics).toEqual(['Grit', 'Craft', 'Trust', 'Resolve'])
  })
})

describe('full-page section content', () => {
  it('computes honour stats from content', () => {
    expect(honourStats(content.honours)).toEqual({ champs: 4, awards: 11, certs: 14 })
  })
  it('has 4 work and 6 lead roles', () => {
    expect(content.experience.filter((e) => e.kind === 'work')).toHaveLength(4)
    expect(content.experience.filter((e) => e.kind === 'lead')).toHaveLength(6)
  })
  it('gives every project a status and a short line', () => {
    for (const p of content.projects) {
      expect(p.status).toBeTruthy()
      expect(p.short).toBeTruthy()
    }
  })
  it('marks 4 big and 4 small honour cards', () => {
    expect(content.honours.filter((h) => h.card === 'big')).toHaveLength(4)
    expect(content.honours.filter((h) => h.card === 'small')).toHaveLength(4)
  })
  it('lists every origin tech in the Tech skills group', () => {
    expect(findUnknownOriginTech(content)).toEqual([])
    expect(findUnknownOriginTech({ ...content, origin: { ...content.origin, tech: ['Cobol'] } })).toEqual(['origin.tech.0'])
  })
})
