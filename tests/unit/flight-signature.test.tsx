import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Signature from '../../src/flight/Signature'
import { sigilCrossD, sigilLettersD, sigilSvgPath } from '../../src/flight/sigilData'

describe('Signature', () => {
  it('renders a decorative svg with M paths and the text Roj', () => {
    const { container } = render(<Signature />)
    const svg = container.querySelector('svg[aria-hidden="true"]')!
    expect(svg).toBeTruthy()
    const paths = [...svg.querySelectorAll('path')]
    expect(paths).toHaveLength(5)
    for (const p of paths) expect(p.getAttribute('d')).toMatch(/^M/)
    expect(container.textContent).toContain('Roj')
  })
})

describe('sigil path pieces', () => {
  it('cross is one closed subpath, letters are four open ones, and they join into sigilSvgPath', () => {
    expect(sigilCrossD().match(/M/g)).toHaveLength(1)
    expect(sigilCrossD().endsWith('Z')).toBe(true)
    expect(sigilLettersD().match(/M/g)).toHaveLength(4)
    expect(sigilLettersD()).not.toContain('Z')
    expect(sigilSvgPath()).toBe(sigilCrossD() + ' ' + sigilLettersD())
  })
})
