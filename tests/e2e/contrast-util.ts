import type { Page } from '@playwright/test'
import { PNG } from 'pngjs'

// axe can't judge text over WebGL. Record every visible text run, hide the glyphs, screenshot the real backdrop,
// and check each run against the worst pixel behind it.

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
      if (!text || !el.closest(scope) || el.closest('[aria-hidden=true],.sr-only,script,style,noscript')) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none') continue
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

  const style = await page.addStyleTag({ content: '*{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;caret-color:transparent!important}' })
  const png = PNG.sync.read(await page.screenshot())
  await style.evaluate((s) => (s as Element).remove())

  const worst: { ratio: number; need: number; text: string }[] = []
  for (const r of runs) {
    // Worst case over the run's box: the pixel whose luminance is furthest from the text's.
    const [tr, tg, tb, ta] = r.rgba
    let min = Infinity
    const x0 = Math.max(0, Math.floor(r.x)), x1 = Math.min(png.width - 1, Math.ceil(r.x + r.w))
    const y0 = Math.max(0, Math.floor(r.y)), y1 = Math.min(png.height - 1, Math.ceil(r.y + r.h))
    for (let y = y0; y <= y1; y += 2) for (let x = x0; x <= x1; x += 2) {
      const i = (y * png.width + x) * 4
      const [br, bg, bb] = [png.data[i], png.data[i + 1], png.data[i + 2]]
      const fr = tr * ta + br * (1 - ta), fg = tg * ta + bg * (1 - ta), fb = tb * ta + bb * (1 - ta)
      min = Math.min(min, ratio(lum(fr, fg, fb), lum(br, bg, bb)))
    }
    worst.push({ ratio: min, need: r.large ? 3 : 4.5, text: r.text.slice(0, 40) })
  }
  return worst.sort((a, b) => a.ratio - b.ratio)
}
