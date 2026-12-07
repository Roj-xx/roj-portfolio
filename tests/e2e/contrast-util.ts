import type { Page } from '@playwright/test'
import { PNG } from 'pngjs'

// axe can't judge text over WebGL. Record every visible text run, screenshot it with and without its glyphs, and check
// each run against the worst real backdrop pixel under or right around its glyphs.

const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const lum = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

type Run = { text: string; x: number; y: number; w: number; h: number; rgba: number[]; large: boolean }

/** Lowest contrast first; `need` is the AA minimum for the run (3 for large text, else 4.5). `scope` limits it to text inside matching elements; `minOpacity` skips text that is fading out. */
export async function textContrast(page: Page, { scope = 'body', minOpacity = 0 } = {}) {
  const runs: Run[] = await page.evaluate(([scope, minOp]) => {
    const out: Run[] = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement!
      const text = n.textContent!.trim()
      // data-contrast: visible text hidden from assistive tech only because an sr-only copy speaks it (the typed HUD log).
      if (!text || !el.closest(scope) || el.closest('[aria-hidden=true]:not([data-contrast]),.sr-only,script,style,noscript')) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none') continue
      // A flip card's face turned away (backface-visibility: hidden, rotated past 90 deg with its parent) is not on screen.
      const face = el.closest<HTMLElement>('.face')
      if (face && getComputedStyle(face).backfaceVisibility === 'hidden' && new DOMMatrix(getComputedStyle(face.parentElement!).transform).multiply(new DOMMatrix(getComputedStyle(face).transform)).m33 < 0) continue
      let op = 1
      for (let e: Element | null = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity
      if (op < minOp) continue
      const range = document.createRange()
      range.selectNodeContents(n)
      for (const r of range.getClientRects()) {
        if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue
        const m = cs.color.match(/[\d.]+/g)!.map(Number)
        out.push({ text, x: r.left, y: Math.max(0, r.top), w: r.width, h: Math.min(r.height, innerHeight - Math.max(0, r.top)), rgba: [m[0], m[1], m[2], (m[3] ?? 1) * op],
          large: parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700) })
      }
    }
    return out
  }, [scope, minOpacity] as const)

  // Two shots: with the text, then glyphs hidden (text-shadow halos stay, they are part of the backdrop). The pixels that
  // differ are the glyphs; the backdrop that counts is what lies under and right around them (2 px), not empty line-box corners.
  const withText = PNG.sync.read(await page.screenshot())
  const style = await page.addStyleTag({ content: '*{color:transparent!important;-webkit-text-fill-color:transparent!important;caret-color:transparent!important}' })
  const png = PNG.sync.read(await page.screenshot())
  await style.evaluate((s) => (s as Element).remove())
  const W = png.width, H = png.height, R = 2
  const near = new Uint8Array(W * H), tmp = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i++) {
    const j = i * 4, d = Math.abs(withText.data[j] - png.data[j]) + Math.abs(withText.data[j + 1] - png.data[j + 1]) + Math.abs(withText.data[j + 2] - png.data[j + 2])
    near[i] = d > 24 ? 1 : 0
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let m = 0; for (let k = Math.max(0, x - R); k <= Math.min(W - 1, x + R) && !m; k++) m = near[y * W + k]; tmp[y * W + x] = m }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let m = 0; for (let k = Math.max(0, y - R); k <= Math.min(H - 1, y + R) && !m; k++) m = tmp[k * W + x]; near[y * W + x] = m }

  const worst: { ratio: number; need: number; text: string }[] = []
  for (const r of runs) {
    // Worst case around the glyphs: the backdrop pixel whose luminance is furthest from the text's.
    const [tr, tg, tb, ta] = r.rgba
    const x0 = Math.max(0, Math.floor(r.x)), x1 = Math.min(W - 1, Math.ceil(r.x + r.w))
    const y0 = Math.max(0, Math.floor(r.y)), y1 = Math.min(H - 1, Math.ceil(r.y + r.h))
    const at = (x: number, y: number) => {
      const i = (y * W + x) * 4, br = png.data[i], bg = png.data[i + 1], bb = png.data[i + 2]
      return ratio(lum(tr * ta + br * (1 - ta), tg * ta + bg * (1 - ta), tb * ta + bb * (1 - ta)), lum(br, bg, bb))
    }
    let min = Infinity, n = 0
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (near[y * W + x]) { n++; min = Math.min(min, at(x, y)) }
    // Glyphs that barely differ from their backdrop leave no mask: fall back to the whole box, which then fails as it should.
    if (n < 4) for (let y = y0; y <= y1; y += 2) for (let x = x0; x <= x1; x += 2) min = Math.min(min, at(x, y))
    worst.push({ ratio: min, need: r.large ? 3 : 4.5, text: r.text.slice(0, 40) })
  }
  return worst.sort((a, b) => a.ratio - b.ratio)
}
