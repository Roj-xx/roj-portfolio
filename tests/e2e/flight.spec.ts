import { expect, test, type Page } from '@playwright/test'

// Project `flight`: WebGL on (SwiftShader in headless), so timeouts are generous and we poll, never sleep.
const ready = (page: Page) => expect(page.locator('[data-flight="ready"]')).toHaveCount(1, { timeout: 15000 })
const panel = (page: Page, id: string) => page.locator(`.flight section#${id}`)
const shown = (page: Page, id: string) =>
  expect
    .poll(() => panel(page, id).evaluate((el) => getComputedStyle(el).visibility === 'visible' && Number(getComputedStyle(el).opacity) > 0.5), { timeout: 15000, message: `#${id} shown` })
    .toBe(true)

/** Boxes of panels the projector currently shows (visible, opacity > 0.5), after the layout has settled. */
async function shownBoxes(page: Page) {
  let last = ''
  await expect
    .poll(async () => {
      const now = await page.evaluate(() =>
        JSON.stringify(
          [...document.querySelectorAll<HTMLElement>('.flight .panel')]
            .filter((el) => getComputedStyle(el).visibility === 'visible' && Number(getComputedStyle(el).opacity) > 0.5)
            .map((el) => { const r = el.getBoundingClientRect(); return { id: el.id, l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) } }),
        ),
      )
      const same = now === last
      last = now
      return same
    }, { timeout: 15000, intervals: [400] })
    .toBe(true)
  return JSON.parse(last) as { id: string; l: number; t: number; r: number; b: number }[]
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

test('desktop panels keep the spike scale (height fit only steps in when needed)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#projects')
  await ready(page)
  await shown(page, 'projects')
  await expect
    .poll(() => panel(page, 'projects').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a), { timeout: 15000 })
    .toBeGreaterThan(1.09)
})

for (const [width, height] of [[390, 844], [360, 640]] as const) {
  test(`resize 1440×900 → ${width}×${height} keeps every shown panel inside the viewport`, async ({ page }) => {
    test.setTimeout(120000) // five stops, each polled for up to 15 s
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await ready(page)
    for (const [key, id] of [['1', 'origin'], ['2', 'projects'], ['3', 'experience'], ['4', 'honours'], ['5', 'contact']] as const) {
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.keyboard.press(key)
      await shown(page, id)
      await page.setViewportSize({ width, height })
      await shown(page, id)
      const boxes = await shownBoxes(page)
      expect(boxes.map((b) => b.id)).toContain(id)
      for (const b of boxes) {
        expect(b.l, `${b.id} left`).toBeGreaterThanOrEqual(-4)
        expect(b.t, `${b.id} top`).toBeGreaterThanOrEqual(-4)
        expect(b.r, `${b.id} right`).toBeLessThanOrEqual(width + 4)
        expect(b.b, `${b.id} bottom`).toBeLessThanOrEqual(height + 4)
      }
    }
  })
}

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
  test('five nav labels are buttons of at least 44x44; Tab reaches all five (also behind the Core) and Enter flies to stop 1', async ({ page }) => {
    test.setTimeout(90000)
    await page.goto('/')
    await ready(page)
    const labels = page.locator('.flight .navlabel')
    await expect(labels).toHaveCount(5)
    // At the hero every label stays keyboard-reachable and in the accessibility tree; behind the Core only the pointer is off.
    await expect.poll(() => labels.evaluateAll((els) => els.every((e) => e.tagName === 'BUTTON' && (e as HTMLElement).tabIndex === 0 && !e.hasAttribute('aria-hidden'))), { timeout: 15000 }).toBe(true)
    for (const el of await labels.all()) {
      const box = (await el.boundingBox())!
      expect(Math.round(box.width)).toBeGreaterThanOrEqual(44) // float noise from the per-frame transform (43.99997)
      expect(Math.round(box.height)).toBeGreaterThanOrEqual(44)
    }
    // Tab through the page: each label gets focus, and a focused label is drawn in full wherever it orbits.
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
