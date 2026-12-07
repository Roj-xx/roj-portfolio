import { expect, test, type Page } from '@playwright/test'
import { useRealisticContent } from './fixtures/realistic'

// Realistic content (fixture), every section at its stop: text and touch targets measured on screen.
// Runs in `flight` (desktop Chrome, resized) and `touch` (Pixel 7 emulation: coarse pointer, touch, no backdrop blur).

const ready = (page: Page) => expect(page.locator('[data-flight="ready"]')).toHaveCount(1, { timeout: 15000 })
const TARGETS = 'button, a' // every control in a section

type Sizes = { id: string; box: { l: number; t: number; r: number; b: number }; text: { s: string; px: number; card: boolean }[]; targets: { s: string; h: number }[] }

/** The parked panel's on-screen sizes, once its box has stopped moving. */
async function measure(page: Page, id: string): Promise<Sizes> {
  let last = ''
  await expect.poll(async () => {
    const now = await page.locator(`.flight section#${id}`).evaluate((p) => {
      const cs = getComputedStyle(p)
      if (cs.visibility !== 'visible' || +cs.opacity < 0.99) return 'moving'
      const r = p.getBoundingClientRect()
      return [r.left, r.top, r.width, r.height].map(Math.round).join()
    })
    const same = now !== 'moving' && now === last
    last = now
    return same
  }, { timeout: 20000, intervals: [400] }).toBe(true)
  return page.locator(`.flight section#${id}`).evaluate((p, sel) => {
    const r = p.getBoundingClientRect(), k = r.width / (p as HTMLElement).offsetWidth
    const text: { s: string; px: number; card: boolean }[] = []
    const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT)
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const el = n.parentElement!
      if (!n.textContent!.trim() || !el.getClientRects().length) continue // not rendered (closed details, display:none)
      text.push({ s: n.textContent!.trim().slice(0, 30), px: +(parseFloat(getComputedStyle(el).fontSize) * k).toFixed(2), card: !!el.closest('.slide') && !el.closest('.mono') }) // slide prose; mono labels (meta, chips) are 12 px by design
    }
    const targets = [...p.querySelectorAll<HTMLElement>(sel)].filter((e) => e.getClientRects().length)
      .map((e) => ({ s: `${e.className || e.tagName} "${e.textContent!.trim().slice(0, 20)}"`, h: +Math.min(e.getBoundingClientRect().height, e.getBoundingClientRect().width).toFixed(2) })) // the smaller side
    return { id: p.id, box: { l: r.left, t: r.top, r: r.right, b: r.bottom }, text, targets }
  }, TARGETS)
}

const minOf = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => (f(x) < f(a) ? x : a))
const report = (label: string, m: Sizes) =>
  console.log(`${label} ${m.id}: min text ${JSON.stringify(minOf(m.text, (t) => t.px))}${m.targets.length ? `, min target ${JSON.stringify(minOf(m.targets, (t) => t.h))}` : ''}`)

for (const [width, height] of [[390, 844], [360, 640]] as const) {
  test(`portrait ${width}×${height}, realistic content: section text >= 12 px and targets >= 44 px on screen`, async ({ page }) => {
    test.setTimeout(150000)
    await useRealisticContent(page)
    await page.setViewportSize({ width, height })
    await page.goto('/?mode=flight#origin')
    await ready(page)
    const check = (m: Sizes) => {
      report(`${width}×${height}`, m)
      expect.soft(m.text.filter((t) => t.px < 12), `${m.id} text`).toEqual([])
      expect.soft(m.targets.filter((t) => Math.round(t.h) < 44), `${m.id} targets`).toEqual([])
      expect.soft(m.box.l, `${m.id} left`).toBeGreaterThanOrEqual(-1)
      expect.soft(m.box.t, `${m.id} top`).toBeGreaterThanOrEqual(-1)
      expect.soft(m.box.r, `${m.id} right`).toBeLessThanOrEqual(width + 1)
      expect.soft(m.box.b, `${m.id} bottom`).toBeLessThanOrEqual(height + 1)
    }
    for (const [key, id] of [['1', 'origin'], ['2', 'projects'], ['3', 'experience'], ['4', 'honours'], ['5', 'contact']] as const) {
      if (key !== '1') await page.keyboard.press(key)
      check(await measure(page, id))
    }
  })
}

test('desktop 1366×768, realistic content: Projects slide prose >= 13 px, labels >= 12 px on screen', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop size')
  await useRealisticContent(page)
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/?mode=flight#projects')
  await ready(page)
  const m = await measure(page, 'projects')
  report('1366×768', m)
  expect(m.text.filter((t) => t.card && t.px < 13)).toEqual([])
  expect(m.text.filter((t) => t.px < 12)).toEqual([])
})
