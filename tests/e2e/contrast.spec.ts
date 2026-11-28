import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'

// axe can't judge text over the live WebGL Core. At the brightest keyframe (Contact, scrolled to the bottom) hide
// the glyphs, screenshot the real backdrop, and check every visible text run against the pixels behind it.

const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const lum = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

type Run = { text: string; x: number; y: number; w: number; h: number; rgba: number[] }

for (const theme of ['dark', 'light'] as const) {
  for (const [width, height] of [[1280, 800], [375, 812]]) {
    test(`text over the live Core is >= 4.5:1, ${theme} at ${width}px`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme)
      await page.setViewportSize({ width, height })
      await page.goto('/?mode=flat')
      await expect(page.locator('[data-testid=core-stage]')).toHaveAttribute('data-core', 'ready', { timeout: 20000 })
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
      await page.waitForTimeout(2500) // scroll smoothing + keyframe settle
      await page.evaluate(() => document.fonts.ready)

      const runs: Run[] = await page.evaluate(() => {
        const out: Run[] = []
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const el = n.parentElement!
          const text = n.textContent!.trim()
          if (!text || el.closest('[aria-hidden=true],script,style,noscript')) continue
          const cs = getComputedStyle(el)
          if (cs.visibility === 'hidden' || cs.display === 'none') continue
          const range = document.createRange()
          range.selectNodeContents(n)
          for (const r of range.getClientRects()) {
            if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue
            const op = (() => { let o = 1; for (let e: Element | null = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o })()
            const m = cs.color.match(/[\d.]+/g)!.map(Number)
            out.push({ text, x: r.left, y: Math.max(0, r.top), w: r.width, h: Math.min(r.height, innerHeight - Math.max(0, r.top)), rgba: [m[0], m[1], m[2], (m[3] ?? 1) * op] })
          }
        }
        return out
      })
      expect(runs.length).toBeGreaterThan(3)

      await page.addStyleTag({ content: '*{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;caret-color:transparent!important}' })
      const png = PNG.sync.read(await page.screenshot())

      const worst: { ratio: number; text: string }[] = []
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
        worst.push({ ratio: min, text: r.text.slice(0, 40) })
      }
      worst.sort((a, b) => a.ratio - b.ratio)
      console.log(`${theme} ${width}px lowest:`, worst.slice(0, 3).map((w) => `${w.ratio.toFixed(2)} "${w.text}"`).join(' | '))
      expect(worst.filter((w) => w.ratio < 4.5)).toEqual([])
    })
  }
}
