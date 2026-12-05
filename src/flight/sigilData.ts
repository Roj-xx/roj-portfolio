// 2D sigil data. No three import: DOM code (Signature, flat-page header) uses this without pulling three into the initial chunk.

type Pt = readonly [number, number]

const ARM_HALF = 0.24 // half-width of the cross bar
const ARM: Pt[] = [[ARM_HALF, -ARM_HALF], [1.4, -ARM_HALF], [1.68, -0.46], [1.95, 0], [1.68, 0.46], [1.4, ARM_HALF]] // right arm ending in a faceted spear tip
const rot = ([x, y]: Pt, k: number): Pt => (k === 0 ? [x, y] : rot([-y, x], k - 1))

/** Closed outline of the cross (counter-clockwise, first point not repeated): four bars with faceted spear-tipped ends, within ±2. */
export const SIGIL_PATH: ReadonlyArray<Pt> = [0, 1, 2, 3].flatMap((k) => ARM.map((p) => rot(p, k)))

/** Letter stroke half-width; geometry and preview both thicken the centrelines by this. */
export const LETTER_HALF = 0.1

// Letters drawn in a unit box (0..1, y up), then placed in a 0.8 x 1.0 box centred on (±1, ±1). Repeated segments retrace and are drawn once.
const UNIT: Record<'R' | 'O' | 'J' | 'X', Pt[]> = {
  R: [[0, 0], [0, 1], [0.75, 1], [1, 0.8], [1, 0.65], [0.75, 0.45], [0.4, 0.45], [0, 0.45], [0.4, 0.45], [1, 0]],
  O: [[0.5, 0], [1, 0.22], [1, 0.78], [0.5, 1], [0, 0.78], [0, 0.22], [0.5, 0]],
  J: [[0.35, 1], [1, 1], [1, 0.25], [0.75, 0], [0.2, 0], [0, 0.25]],
  X: [[0, 1], [0.5, 0.5], [1, 1], [0.5, 0.5], [0, 0], [0.5, 0.5], [1, 0]],
}
const AT = { R: [-1, 1], O: [1, 1], J: [-1, -1], X: [1, -1] } as const
const place = (k: keyof typeof UNIT): Pt[] => UNIT[k].map(([u, v]) => [AT[k][0] + (u - 0.5) * 0.8, AT[k][1] + (v - 0.5) * 1.0])

/** Letter centreline polylines, one per quadrant: R top-left, O top-right, J bottom-left, X bottom-right. */
export const SIGIL_LETTERS: Record<'R' | 'O' | 'J' | 'X', ReadonlyArray<Pt>> = { R: place('R'), O: place('O'), J: place('J'), X: place('X') }

/** Letter strokes in mesh order (R, O, J, X; a retraced stroke once). makeSigil builds part k+1 from segment k; form layouts index the same list. */
export const SIGIL_SEGMENTS: ReadonlyArray<readonly [Pt, Pt]> = (() => {
  const out: [Pt, Pt][] = [], seen = new Set<string>()
  for (const pts of Object.values(SIGIL_LETTERS)) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1].join(), b = pts[i].join()
      if (seen.has(a + '|' + b) || seen.has(b + '|' + a)) continue
      seen.add(a + '|' + b)
      out.push([pts[i - 1], pts[i]])
    }
  }
  return out
})()

const n = (v: number) => +v.toFixed(3)
const sub = (pts: ReadonlyArray<Pt>) => 'M' + pts.map(([x, y]) => `${n(x)} ${n(-y)}`).join(' L')

/** Cross outline only: one closed subpath (fill or stroke it). y is flipped for SVG: use viewBox="-2.2 -2.2 4.4 4.4". */
export const sigilCrossD = (): string => sub(SIGIL_PATH) + ' Z'

/** One letter's open centreline subpath. Stroke it (round caps, width 2 * LETTER_HALF); never fill. */
export const sigilLetterD = (k: 'R' | 'O' | 'J' | 'X'): string => sub(SIGIL_LETTERS[k])

/** Letters only: four open subpaths R, O, J, X. */
export const sigilLettersD = (): string => (['R', 'O', 'J', 'X'] as const).map(sigilLetterD).join(' ')

/** Cross outline then R, O, J, X in one `d`. */
export const sigilSvgPath = (): string => sigilCrossD() + ' ' + sigilLettersD()
