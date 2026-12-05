import { describe, expect, it } from 'vitest'
import { CHAPTERS, chapterForKey } from '../../src/chapters'

const ev = (key: string, over: Partial<Parameters<typeof chapterForKey>[0]> = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  target: null as EventTarget | null,
  ...over,
})

describe('chapterForKey', () => {
  it('maps 1-5 to chapters in order', () => {
    expect(['1', '2', '3', '4', '5'].map((k) => chapterForKey(ev(k)))).toEqual([
      'origin',
      'projects',
      'experience',
      'honours',
      'contact',
    ])
    expect(CHAPTERS.map((c) => c.numeral)).toEqual(['I', 'II', 'III', 'IV', 'V'])
  })
  it('ignores other keys', () => expect(chapterForKey(ev('6'))).toBeNull())
  it('ignores modifier combos', () => {
    for (const m of ['ctrlKey', 'metaKey', 'altKey'] as const)
      expect(chapterForKey(ev('1', { [m]: true }))).toBeNull()
  })
  it('ignores typing targets', () => {
    for (const el of [
      document.createElement('input'),
      document.createElement('textarea'),
      Object.assign(document.createElement('div'), { contentEditable: 'true' }),
    ]) {
      if (el.contentEditable === 'true') el.setAttribute('contenteditable', 'true')
      expect(chapterForKey(ev('1', { target: el }))).toBeNull()
    }
  })
})
