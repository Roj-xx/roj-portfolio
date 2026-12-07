// Scroll → camera map: a fly segment between stops, then a hold that pins the camera while the page steps.
// Pure on purpose: no three.js, so it stays in the entry chunk.
export const FLY = 1.6, STEP = 0.9, SETTLE = 0.5 // screens

export type Seg = { kind: 'fly' | 'hold'; stop: number; from: number; len: number; steps: number } // fly: stop = destination; from/len in screens
export type Mapped = { c: number; stop: number; h: number; step: number; seg: Seg; u: number } // u = 0..1 within seg

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smoother = (u: number) => u * u * u * (u * (u * 6 - 15) + 10) // same quintic as route.ts

export function buildSegments(steps: number[]): Seg[] {
  const segs: Seg[] = []
  let from = 0
  steps.forEach((n, i) => {
    segs.push({ kind: 'fly', stop: i + 1, from, len: FLY, steps: 0 })
    from += FLY
    const len = SETTLE + n * STEP
    segs.push({ kind: 'hold', stop: i + 1, from, len, steps: n })
    from += len
  })
  return segs
}

export const totalScreens = (segs: Seg[]) => { const l = segs[segs.length - 1]; return l.from + l.len }

export function mapScroll(segs: Seg[], y01: number): Mapped {
  const s = clamp(y01) * totalScreens(segs)
  const seg = segs.find(g => s < g.from + g.len) ?? segs[segs.length - 1]
  const u = clamp((s - seg.from) / seg.len)
  if (seg.kind === 'fly') {
    // The first half of a flight still reports the stop being left, at its last step with the hold full: its section fades out where it was.
    const left = u < 0.5 ? segs[segs.indexOf(seg) - 1] : undefined
    return { c: seg.stop - 1 + smoother(u), stop: u < 0.5 ? seg.stop - 1 : seg.stop, h: left ? 1 : 0, step: left ? left.steps - 1 : 0, seg, u }
  }
  const h = seg.steps ? clamp((s - seg.from - SETTLE) / (seg.steps * STEP)) : 0
  return { c: seg.stop, stop: seg.stop, h, step: Math.max(0, Math.min(seg.steps - 1, Math.floor(h * seg.steps))), seg, u }
}

const holdOf = (segs: Seg[], stop: number) => segs.find(g => g.kind === 'hold' && g.stop === stop)!

export function holdStart(segs: Seg[], stop: number): number {
  return stop === 0 ? 0 : holdOf(segs, stop).from / totalScreens(segs)
}

export function stepY(segs: Seg[], stop: number, step: number): number {
  return (holdOf(segs, stop).from + SETTLE + step * STEP) / totalScreens(segs)
}

export function sectionVis(m: Mapped, chapter: number): number {
  const stop = chapter + 1, { seg, u } = m
  if (seg.kind === 'hold') return seg.stop === stop ? 1 : 0
  if (seg.stop === stop) return clamp((u - 0.75) / 0.25)
  if (seg.stop === stop + 1) return clamp(1 - u / 0.25)
  return 0
}
