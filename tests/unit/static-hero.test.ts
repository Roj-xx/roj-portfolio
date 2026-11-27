import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { content } from '../../src/content'

const html = readFileSync('index.html', 'utf8')
const text = (key: string) =>
  html.match(new RegExp(`data-hero="${key}"[^>]*>([^<]*)<`))?.[1]

describe('static first-paint hero in index.html', () => {
  it('matches content so the pre-JS paint cannot go stale', () => {
    expect(text('h1')).toBe(content.name)
    expect(text('name')).toBe(content.fullName)
    expect(text('headline')).toBe(content.headline)
  })
  it('links the same resume as the React nav', () => {
    expect(html.match(/<a href="([^"]*)"[^>]*>Resume</)?.[1]).toBe(content.contact.resume)
  })
})
