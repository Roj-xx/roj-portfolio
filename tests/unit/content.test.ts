import { describe, expect, it } from 'vitest'
import { content } from '../../src/content'
import { findMissingFiles, findPlaceholders, findUnknownStack } from '../../src/content.check'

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

describe('honours', () => {
  it('has 3 TBD placeholder entries', () => {
    expect(content.honours).toHaveLength(3)
    content.honours.forEach((h) => Object.values(h).forEach((v) => expect(v.startsWith('TBD')).toBe(true)))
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
