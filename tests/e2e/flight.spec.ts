import { expect, test, type Page } from '@playwright/test'
import { FORM_OF, LAYOUTS } from '../../src/flight/formLayouts'
import { coreFit, coreSpot, frameUp, right, STOPS } from '../../src/flight/route'

// Project `flight`: WebGL on (SwiftShader in headless), so timeouts are generous and we poll, never sleep.
const ready = (page: Page) => expect(page.locator('[data-flight="ready"]')).toHaveCount(1, { timeout: 15000 })
const panel = (page: Page, id: string) => page.locator(`.flight section#${id}`)
const shown = (page: Page, id: string) =>
  expect
    .poll(() => panel(page, id).evaluate((el) => getComputedStyle(el).visibility === 'visible' && Number(getComputedStyle(el).opacity) > 0.5), { timeout: 15000, message: `#${id} shown` })
    .toBe(true)
/** The flight's store, read in the page: import the exact URL the app loaded (Vite may add ?t=), so it is the same module instance. */
const ui = (page: Page) => page.evaluate(async (path) => {
  const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => new URL(n).pathname === path)!
  const s = (await import(url)) as typeof import('../../src/flight/store')
  return { stop: s.getUI().stop, step: s.getUI().step, seg: s.scroll.m.seg.kind, start: s.scroll.m.h < 0.05 }
}, '/src/flight/store.ts')

const CORE_SCALE = 0.65 // Core.tsx SCALE: sigil units to world units
/** The Core's resting screen box at stop k: its spot (route.ts) projected through the parked camera (at the stop, fov 55), sized by
 *  its form's part centres plus a stroke's half width (0.3) each way, and 10% for the Contact pulse;
 *  checked against screenshots at 1440x900 (the real form sits ~20 px inside this box). No dev hook exposes the live Core box; this is the same math. */
function coreBox(k: number, w: number, h: number) {
  const s = STOPS[k], portrait = w / h < 0.8
  const v = coreSpot(k, portrait).sub(s.at)
  const px = h / 2 / (v.dot(s.dir) * Math.tan((55 / 2) * (Math.PI / 180))) // screen px per world unit at the Core's depth
  const cx = w / 2 + v.dot(right(s.dir)) * px, cy = h / 2 - v.dot(frameUp(s.dir)) * px
  const k2 = CORE_SCALE * coreFit(portrait) * (k === 5 ? 1.1 : 1) * px, ps = LAYOUTS[FORM_OF[k]]
  const ext = (i: 0 | 1, f: (...n: number[]) => number) => f(...ps.map((q) => q.p[i])) + (f === Math.max ? 0.3 : -0.3)
  return { l: cx + ext(0, Math.min) * k2, r: cx + ext(0, Math.max) * k2, t: cy - ext(1, Math.max) * k2, b: cy - ext(1, Math.min) * k2 }
}

test('scene reports ready and key 2 flies to Projects', async ({ page }) => {
  await page.goto('/')
  await ready(page)
  await page.keyboard.press('2')
  await expect.poll(() => page.evaluate(() => location.hash), { timeout: 6000 }).toBe('#projects')
  await expect(panel(page, 'projects')).not.toHaveAttribute('inert', { timeout: 6000 })
  await expect
    .poll(() => panel(page, 'projects').evaluate((el) => getComputedStyle(el).visibility), { timeout: 6000 })
    .toBe('visible')
  await expect.poll(() => page.evaluate(() => document.activeElement?.id), { timeout: 15000, message: 'the arrived panel takes focus' }).toBe('projects')
})

test('deep link /#experience starts at stop 3, also after a reload', async ({ page }) => {
  test.setTimeout(60000) // two loads, two scene-ready waits
  await page.goto('/#experience')
  for (const pass of ['load', 'reload']) {
    if (pass === 'reload') await page.reload()
    await ready(page)
    await expect(page.locator('.flight .rail button[aria-current="true"]')).toContainText('Experience')
    await expect(panel(page, 'experience')).not.toHaveAttribute('inert')
    await shown(page, 'experience')
    expect(await page.evaluate(() => location.hash)).toBe('#experience')
  }
})

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`each stop shows its section full width with unscaled text, clear of the Core, at ${width}×${height}`, async ({ page }) => {
    test.setTimeout(120000)
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await ready(page)
    for (const [key, id] of [['1', 'origin'], ['2', 'projects'], ['3', 'experience'], ['4', 'honours'], ['5', 'contact']] as const) {
      await page.keyboard.press(key)
      await expect.poll(() => panel(page, id).evaluate((el) => Number(getComputedStyle(el).opacity)), { timeout: 15000, message: `#${id} fully shown` }).toBe(1)
      const k = Number(key)
      const m = await panel(page, id).evaluate((el) => {
        const r = el.getBoundingClientRect(), sec = el.querySelector('.sec')!, sr = sec.getBoundingClientRect(), cs = getComputedStyle(sec)
        const text: { s: string; l: number; t: number; r: number; b: number }[] = []
        const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          if (!n.textContent!.trim() || n.parentElement!.closest('.sr-only')) continue
          const range = document.createRange()
          range.selectNodeContents(n)
          for (const q of range.getClientRects()) if (q.width > 1 && q.right > 0 && q.left < innerWidth && q.bottom > 0 && q.top < innerHeight)
            text.push({ s: n.textContent!.trim().slice(0, 24), l: q.left, t: q.top, r: q.right, b: q.bottom })
        }
        return {
          l: r.left, r: r.right, inner: sr.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
          transforms: [el, ...el.querySelectorAll('h2, h3')].map((e) => getComputedStyle(e).transform),
          text,
        }
      })
      expect(m.l, `${id} left edge`).toBeLessThanOrEqual(1)
      expect(m.r, `${id} right edge`).toBeGreaterThanOrEqual(width - 1)
      expect(m.inner, `${id} content width`).toBeGreaterThanOrEqual(0.8 * Math.min(width, 1240))
      expect(m.transforms.filter((t) => t !== 'none'), `${id} unscaled`).toEqual([])
      expect(m.text.length, `${id} text measured`).toBeGreaterThan(0)
      const c = coreBox(k, width, height)
      const hits = m.text.filter((q) => q.l < c.r && c.l < q.r && q.t < c.b && c.t < q.b).map((q) => q.s)
      expect(hits, `${id}: text under the Core ${JSON.stringify(c)}`).toEqual([])
    }
  })
}

test('keys 1-5 land at each hold with the step at 0, also after stepping on', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/')
  await ready(page)
  for (const k of [1, 2, 3, 4, 5]) {
    await page.keyboard.press(String(k))
    await expect.poll(async () => JSON.stringify(await ui(page)), { timeout: 15000 }).toBe(JSON.stringify({ stop: k, step: 0, seg: 'hold', start: true }))
  }
  // From a later step of Projects, key 2 lands back on its first slide.
  await page.keyboard.press('2')
  await expect.poll(async () => (await ui(page)).stop, { timeout: 15000 }).toBe(2)
  await page.getByRole('button', { name: 'Next project' }).click()
  await expect.poll(async () => (await ui(page)).step, { timeout: 10000 }).toBe(1)
  await page.keyboard.press('2')
  await expect.poll(async () => (await ui(page)).step, { timeout: 10000 }).toBe(0)
})

test('losing the WebGL context switches to the flat page at the same chapter', async ({ page }) => {
  await page.goto('/#experience')
  await ready(page)
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#experience')
  await page.evaluate(() => {
    const c = document.querySelector('.flight canvas') as HTMLCanvasElement
    ;(c.getContext('webgl2') ?? c.getContext('webgl'))!.getExtension('WEBGL_lose_context')!.loseContext()
  })
  await expect(page.locator('.flight')).toHaveCount(0, { timeout: 5000 })
  await expect(page.locator('#experience')).toBeInViewport({ timeout: 5000 })
})

test.describe('hero navigation', () => {
  test('five nav labels are buttons of at least 44x44; Tab reaches all five and Enter flies to stop 1', async ({ page }) => {
    test.setTimeout(90000)
    await page.goto('/')
    await ready(page)
    const labels = page.locator('.flight .navlabel')
    await expect(labels).toHaveCount(5)
    // At the hero every label stays keyboard-reachable and in the accessibility tree; each stays in its corner.
    await expect.poll(() => labels.evaluateAll((els) => els.every((e) => e.tagName === 'BUTTON' && (e as HTMLElement).tabIndex === 0 && !e.hasAttribute('aria-hidden'))), { timeout: 15000 }).toBe(true)
    for (const el of await labels.all()) {
      const box = (await el.boundingBox())!
      expect(Math.round(box.width)).toBeGreaterThanOrEqual(44) // float noise from the per-frame transform (43.99997)
      expect(Math.round(box.height)).toBeGreaterThanOrEqual(44)
    }
    // Tab through the page: each label gets focus, and a focused label is drawn in full.
    const reached = new Set<string>()
    for (let n = 0; n < 24 && reached.size < 5; n++) {
      await page.keyboard.press('Tab')
      const t = await page.evaluate(() => (document.activeElement?.classList.contains('navlabel') ? document.activeElement.textContent!.trim() : null))
      if (!t) continue
      reached.add(t)
      await expect.poll(() => page.evaluate(() => Number((document.activeElement as HTMLElement).style.opacity)), { timeout: 3000 }).toBeGreaterThan(0.99)
    }
    expect([...reached].sort()).toEqual(['I Origin', 'II Projects', 'III Experience', 'IV Honours', 'V Contact'].sort())
    const origin = labels.filter({ hasText: 'I Origin' })
    await origin.focus()
    await expect(origin).toBeFocused()
    await page.keyboard.press('Enter')
    await expect.poll(() => page.evaluate(() => location.hash), { timeout: 15000 }).toBe('#origin')
    await expect(page.locator('.flight .rail button[aria-current="true"]')).toContainText('Origin', { timeout: 15000 })
  await expect.poll(() => page.evaluate(() => document.activeElement?.id), { timeout: 15000, message: 'the arrived panel takes focus' }).toBe('origin') // the label faded out under focus; focus moved on, never left on a hidden element
    expect(await labels.evaluateAll((els) => els.some((e) => e === document.activeElement))).toBe(false)
  })

  test('clicking the Core at the hero flies to stop 1', async ({ page }) => {
    await page.goto('/')
    await ready(page)
    await expect.poll(() => page.evaluate(() => Number(document.getElementById('hero')?.style.opacity) === 1), { timeout: 15000 }).toBe(true)
    const box = (await page.locator('.flight canvas').boundingBox())!
    await expect.poll(async () => {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      return page.evaluate(() => location.hash)
    }, { timeout: 30000, intervals: [1500] }).toBe('#origin')
  })
})

test('portrait 390×844: the bottom rail row still flies to a chapter', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await ready(page)
  await page.locator('.flight .rail').getByRole('button', { name: 'Experience' }).click()
  await expect.poll(() => page.evaluate(() => location.hash), { timeout: 15000 }).toBe('#experience')
  await expect(page.locator('.flight .rail button[aria-current="true"]')).toHaveAttribute('aria-label', 'Experience')
  await expect.poll(() => page.evaluate(() => document.activeElement?.id), { timeout: 15000, message: 'the arrived panel takes focus' }).toBe('experience')
})

test('before the scene is ready: a silhouette Core and a skip link that lands focus on Origin', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>((r) => { release = r })
  await page.route((u) => u.pathname.startsWith('/src/flight/scene/'), async (route) => { await held; await route.continue() })
  await page.goto('/')
  await expect(page.locator('[data-flight="loading"] [data-testid=core-silhouette]')).toBeVisible()
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()
  await page.keyboard.press('Enter')
  release()
  await ready(page)
  await expect(page.locator('[data-testid=core-silhouette]')).toBeHidden()
  await expect.poll(() => page.evaluate(() => document.activeElement?.id), { timeout: 15000, message: 'the arrived panel takes focus' }).toBe('origin')
})

for (const [width, height] of [[1440, 900], [1280, 720], [390, 844], [360, 740]] as const) {
  test(`hero nav labels stay on screen and clear of the sigil at ${width}×${height}`, async ({ page }) => {
    test.setTimeout(60000)
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await ready(page)
    const labels = page.locator('.flight .navlabel')
    await expect.poll(() => labels.evaluateAll((els) => els.every((e) => Number((e as HTMLElement).style.opacity) > 0.99)), { timeout: 15000 }).toBe(true)
    await page.waitForTimeout(1500) // let the corner drift cover its range
    const boxes = await labels.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom } }))
    const hero = await page.locator('#hero [data-hero]').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom } }))
    // The sigil sits at the screen centre; ~0.2 of the short side is a slightly generous half-extent.
    const hx = Math.min(width, height) * 0.2, cx = width / 2, cy = height / 2
    // No label overlaps another, or the hero title, kicker and hint.
    const hit = (a: typeof boxes[0], c: typeof boxes[0]) => a.l < c.r && c.l < a.r && a.t < c.b && c.t < a.b
    boxes.forEach((a, i) => { boxes.slice(i + 1).forEach((c) => expect(hit(a, c)).toBe(false)); hero.forEach((h) => expect(hit(a, h)).toBe(false)) })
    for (const b of boxes) {
      expect(b.l).toBeGreaterThanOrEqual(0); expect(b.t).toBeGreaterThanOrEqual(0)
      expect(b.r).toBeLessThanOrEqual(width); expect(b.b).toBeLessThanOrEqual(height)
      expect(b.r < cx - hx || b.l > cx + hx || b.b < cy - hx || b.t > cy + hx).toBe(true)
    }
  })
}
