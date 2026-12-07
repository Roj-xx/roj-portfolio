import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { content } from '../../src/content'
import { HERO_TEXT } from '../../src/flight/heroText'

const html = readFileSync('index.html', 'utf8')
const text = (key: string) =>
  html.match(new RegExp(`data-hero="${key}"[^>]*>([^<]*)<`))?.[1]

describe('static first-paint hero in index.html', () => {
  it('matches HeroCopy so the pre-JS paint cannot go stale', () => {
    expect(text('kicker')).toBe(HERO_TEXT.kicker)
    expect(text('title')).toBe(HERO_TEXT.title)
    expect(html).not.toMatch(/data-hero="hint"/) // the how-to-start line lives in LOG 00
  })
  it('keeps the name off the first screen', () => {
    expect(html).not.toMatch(/data-hero="(h1|name)"/)
  })
  it('links the same resume as the React rail', () => {
    expect(html.match(/<a href="([^"]*)"[^>]*>Resume</)?.[1] ?? '').toBe(content.contact.resume)
  })
})
